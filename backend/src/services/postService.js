const { logError } = require('../utils/safeErrorLog')
const {
  Alias,
  AttributeValue,
  Category,
  CategoryAttribute,
  Comment,
  Conversation,
  MatchSuggestion,
  Post,
  PostFollow,
  PostDraft,
  PostLike,
  PostView,
  SavedPost,
  User,
  UserBlock,
  VerificationChallenge,
} = require('../models')
const imageService = require('./imageService')
const vietmapService = require('./vietmapService')
const ApiError = require('../utils/ApiError')
const { hashAnswer } = require('../utils/crypto')
const { blurPoint, distanceMeters, toGeoLine, toGeoPoint } = require('../utils/geo')
const { escapeRegex, hasDiacritics, lowercaseText, normalizeText } = require('../utils/text')
const { endOfVnDay, startOfVnDay, vnTimeRange } = require('../utils/vnTime')
const { notifyPendingPost } = require('./backofficeNotificationEvents')

const HOUR = 60 * 60 * 1000
const RANGE_HOURS = { '24h': 24, '7d': 24 * 7, '30d': 24 * 30 }
const HOT_WINDOW_MS = 7 * 24 * HOUR
// Bài đã trao trả vẫn hiện thêm 7 ngày rồi tự ẩn
const RETURNED_LISTED_MS = 7 * 24 * HOUR
const EXCERPT_MAX = 160
const MAX_KEYWORDS = 8
const DETAIL_COMMENTS_MAX = 50
// Một người mở lại cùng bài trong 24 giờ chỉ tính một lượt xem
const VIEW_COUNT_GAP_MS = 24 * HOUR
const POST_NOT_FOUND = 'Bài đăng không tồn tại hoặc đã bị ẩn.'
// Gợi ý ghép cặp còn chờ người dùng phản hồi
const ACTIVE_MATCH_STATES = ['pending', 'confirmed_one']

// Bài công khai chỉ có bài đang tìm, đã liên hệ (và đã trao trả trong 7 ngày).
// Bài Đã đóng chỉ chủ bài, Moderator, Admin xem được
const LISTED_STATUSES = ['searching', 'contacted']
// Trạng thái chủ bài được sửa bài; được đóng bài hoặc đánh dấu đã trao trả
const EDITABLE_STATUSES = ['pending', 'rejected', 'searching']
const CLOSABLE_STATUSES = ['searching', 'contacted']

const SORTS = {
  new: { createdAt: -1, _id: -1 },
  // Bằng điểm thì bài mới hơn đứng trước, _id để thứ tự giữa các trang luôn cố định
  hot: { hotScore: -1, createdAt: -1, _id: -1 },
}

// Điều kiện cứng của bài công khai, không phụ thuộc tham số client gửi lên:
// đã được duyệt, không bị ẩn, bài Đã trao trả chỉ hiện trong 7 ngày kể từ lúc trao trả
const publicCondition = (now, statuses = LISTED_STATUSES) => ({
  isHidden: false,
  $or: [
    { status: { $in: statuses } },
    {
      status: 'returned',
      statusHistory: {
        $elemMatch: { status: 'returned', changedAt: { $gte: new Date(now - RETURNED_LISTED_MS) } },
      },
    },
  ],
})

// Như publicCondition nhưng kiểm tra trên bài đã tải
const isPublic = (post, now, statuses = LISTED_STATUSES) => {
  if (post.isHidden) return false
  if (statuses.includes(post.status)) return true
  const returnedAt = post.statusHistory?.findLast((item) => item.status === 'returned')?.changedAt
  return post.status === 'returned' && Boolean(returnedAt) && returnedAt >= now - RETURNED_LISTED_MS
}

const eventTimeConditions = ({ range = 'all', from, to }, now) => {
  if (range === 'all') return []
  const start =
    range === 'custom' ? from && startOfVnDay(from) : new Date(now - RANGE_HOURS[range] * HOUR)
  const end = range === 'custom' && to ? endOfVnDay(to) : null
  const conditions = []
  if (start) conditions.push({ $or: [{ timeFrom: { $gte: start } }, { timeTo: { $gte: start } }] })
  if (end) conditions.push({ timeFrom: { $lte: end } })
  return conditions
}

// Bài phải chứa đủ mọi từ khóa, mỗi từ khóa khớp ở đầu một từ ("an" không khớp "thanh").
// Từ gõ có dấu so với chữ có dấu ("ví" chỉ ra ví), gõ không dấu thì so với chữ đã bỏ dấu
// ("vi" ra cả ví, viên, viết)
const keywordCondition = (q) => {
  const words = lowercaseText(q).split(' ').filter(Boolean).slice(0, MAX_KEYWORDS)
  return words.map((word) => {
    const field = hasDiacritics(word) ? 'searchTextVi' : 'searchText'
    return { [field]: { $regex: `(^| )${escapeRegex(word)}` } }
  })
}

const wordsInTerm = (term) => String(term).match(/[\p{L}\p{N}]+/gu) ?? []

const searchWordCondition = (word, queryWord = word) => {
  const field = hasDiacritics(queryWord) ? 'searchTextVi' : 'searchText'
  const value = field === 'searchTextVi' ? lowercaseText(word) : normalizeText(word)
  return { [field]: { $regex: `(^| )${escapeRegex(value)}` } }
}

const searchTermCondition = (term, query) => {
  const words = [...new Set(wordsInTerm(term).slice(0, MAX_KEYWORDS))]
  return words.length ? { $and: words.map((word) => searchWordCondition(word, query)) } : null
}

const aliasAwareTextCondition = async (q) => {
  const queryWords = lowercaseText(q).split(' ').filter(Boolean).slice(0, MAX_KEYWORDS)
  const queryTerms = [...new Set([lowercaseText(q), ...queryWords].filter(Boolean))]
  const collation = { locale: 'vi', strength: 1 }
  const [aliasMatches, canonicalCategories, canonicalValues] = await Promise.all([
    Alias.find({ term: { $in: queryTerms } })
      .collation(collation)
      .select('term category attributeValue')
      .lean(),
    Category.find({
      isActive: { $ne: false },
      $or: [{ name: { $in: queryTerms } }, { slug: { $in: queryTerms } }],
    })
      .collation(collation)
      .select('_id name')
      .lean(),
    AttributeValue.find({ value: { $in: queryTerms } })
      .collation(collation)
      .select('_id value')
      .lean(),
  ])

  const targetsByTerm = new Map()
  const addTarget = (term, type, id) => {
    const key = normalizeText(term)
    const targets = targetsByTerm.get(key) ?? new Set()
    targets.add(`${type}:${id}`)
    targetsByTerm.set(key, targets)
  }
  for (const alias of aliasMatches) {
    if (alias.attributeValue) addTarget(alias.term, 'value', alias.attributeValue)
    else if (!alias.attribute) addTarget(alias.term, 'category', alias.category)
  }
  for (const category of canonicalCategories) addTarget(category.name, 'category', category._id)
  for (const value of canonicalValues) addTarget(value.value, 'value', value._id)

  if (!targetsByTerm.size) return { $and: keywordCondition(q) }

  const categoryIds = [
    ...new Set(
      [...targetsByTerm.values()]
        .flatMap((targets) => [...targets])
        .filter((target) => target.startsWith('category:'))
        .map((target) => target.slice('category:'.length))
    ),
  ]
  const valueIds = [
    ...new Set(
      [...targetsByTerm.values()]
        .flatMap((targets) => [...targets])
        .filter((target) => target.startsWith('value:'))
        .map((target) => target.slice('value:'.length))
    ),
  ]
  const [categories, categoryAliases, values, valueAliases] = await Promise.all([
    categoryIds.length
      ? Category.find({ _id: { $in: categoryIds }, isActive: { $ne: false } })
          .select('_id name')
          .lean()
      : [],
    categoryIds.length
      ? Alias.find({
          category: { $in: categoryIds },
          attribute: null,
          attributeValue: null,
        })
          .select('term category')
          .lean()
      : [],
    valueIds.length
      ? AttributeValue.find({ _id: { $in: valueIds } })
          .select('_id value')
          .lean()
      : [],
    valueIds.length
      ? Alias.find({ attributeValue: { $in: valueIds } })
          .select('term attributeValue')
          .lean()
      : [],
  ])
  const termsByTarget = new Map()
  const aliasTargets = new Set()
  const addTerm = (type, id, term) => {
    const key = `${type}:${id}`
    const terms = termsByTarget.get(key) ?? new Map()
    terms.set(normalizeText(term), term)
    termsByTarget.set(key, terms)
  }
  for (const category of categories) addTerm('category', category._id, category.name)
  for (const alias of categoryAliases) {
    addTerm('category', alias.category, alias.term)
    aliasTargets.add(`category:${alias.category}`)
  }
  for (const value of values) addTerm('value', value._id, value.value)
  for (const alias of valueAliases) {
    addTerm('value', alias.attributeValue, alias.term)
    aliasTargets.add(`value:${alias.attributeValue}`)
  }
  if (!aliasTargets.size) return { $and: keywordCondition(q) }

  const alternativesFor = (term) => {
    const alternatives = new Map([[`word:${normalizeText(term)}`, searchWordCondition(term, term)]])
    for (const target of targetsByTerm.get(normalizeText(term)) ?? []) {
      if (!aliasTargets.has(target)) continue
      for (const equivalent of termsByTarget.get(target)?.values() ?? []) {
        const condition = searchTermCondition(equivalent, term)
        if (condition) alternatives.set(`term:${normalizeText(equivalent)}`, condition)
      }
    }
    return [...alternatives.values()]
  }
  const expandedWords = queryWords.map((word) => ({ $or: alternativesFor(word) }))
  const fullTermConditions = [...(targetsByTerm.get(normalizeText(q)) ?? [])]
    .filter((target) => aliasTargets.has(target))
    .flatMap((target) => [...(termsByTarget.get(target)?.values() ?? [])])
    .map((term) => searchTermCondition(term, q))
    .filter(Boolean)

  return {
    $or: [
      { $and: keywordCondition(q) },
      ...(expandedWords.length ? [{ $and: expandedWords }] : []),
      ...fullTermConditions,
    ],
  }
}

const PARTIAL_USERNAME = /^[a-zA-Z0-9._]{1,30}$/
const USERNAME_MIN = 3
const OWNER_MATCH_MAX = 50

const searchCondition = async (q) => {
  const trimmed = q.trim()
  const byName = trimmed.startsWith('@')
  const name = byName ? trimmed.slice(1) : trimmed
  const isName = PARTIAL_USERNAME.test(name) && (byName || name.length >= USERNAME_MIN)
  if (byName && !isName) return { _id: null }
  if (!isName) return aliasAwareTextCondition(q)

  const owners = await User.find({ username: { $regex: `^${escapeRegex(name)}`, $options: 'i' } })
    .select('_id')
    .limit(OWNER_MATCH_MAX)
    .lean()
  const byOwner = { owner: { $in: owners.map((user) => user._id) } }
  if (byName) return byOwner

  const byText = await aliasAwareTextCondition(q)
  return { $or: [byText, byOwner] }
}

const findCategoryId = async (slug) => {
  const category = await Category.findOne({ slug, isActive: { $ne: false } }).select('_id')
  // Đúng định dạng nhưng không có trong CSDL, thường do Admin vừa xoá danh mục khi người dùng
  // đang lọc theo nó. Mã riêng để frontend giữ danh sách đang xem và gợi ý bỏ bộ lọc này
  if (!category) {
    throw new ApiError(
      422,
      'Danh mục này không còn tồn tại.',
      [{ field: 'category', message: 'Danh mục này không còn tồn tại.' }],
      'CATEGORY_NOT_FOUND'
    )
  }
  return category._id
}

const excerpt = (text) =>
  text.length > EXCERPT_MAX ? `${text.slice(0, EXCERPT_MAX).trimEnd()}…` : text

// Người đăng/người bình luận: chỉ tên và ảnh đại diện. Chưa có ảnh thì null, không bỏ field
const toAuthor = (user) =>
  user ? { username: user.username, avatarUrl: user.avatarUrl || null } : null

// Dữ liệu card trên Trang chủ/Tin hot. Không trả vị trí chính xác, đồ bên trong,
// lịch sử trạng thái hay thông tin liên hệ của người đăng
const toPostCard = (post) => ({
  id: post._id,
  slug: post.slug,
  type: post.type,
  status: post.status,
  category: post.category
    ? { slug: post.category.slug, name: post.category.name, icon: post.category.icon }
    : null,
  title: post.title,
  excerpt: excerpt(post.description),
  coverImage: post.images?.[0]?.url ?? null,
  imageCount: post.images?.length ?? 0,
  area: post.area,
  placeName: post.placeName,
  placeNameTo: post.placeNameTo ?? '',
  locType: post.locType,
  timeFrom: post.timeFrom,
  timeTo: post.timeTo,
  createdAt: post.createdAt,
  author: toAuthor(post.owner),
  counts: {
    likes: post.likeCount ?? 0,
    comments: post.commentCount ?? 0,
    views: post.viewCount ?? 0,
  },
})

// Gắn trạng thái Thích, Lưu, Theo dõi của người xem vào card (Guest không có)
const withViewerState = async (cards, viewer) => {
  if (!viewer || !cards.length) return cards
  const where = { user: viewer._id, post: { $in: cards.map((card) => card.id) } }
  const [liked, saved, following] = await Promise.all(
    [PostLike, SavedPost, PostFollow].map(
      async (Model) => new Set((await Model.find(where).distinct('post')).map(String))
    )
  )
  return cards.map((card) => {
    const id = String(card.id)
    return {
      ...card,
      viewer: { liked: liked.has(id), saved: saved.has(id), following: following.has(id) },
    }
  })
}

// Lần đổi trạng thái gần nhất. Sửa nội dung cũng phải duyệt lại nên cũng ghi vào statusHistory
const lastChangedAt = (post) => post.statusHistory?.at(-1)?.changedAt ?? post.createdAt

const seenPostIds = async (posts, viewer) => {
  if (!viewer || !posts.length) return new Set()
  const views = await PostView.find({ viewer: viewer._id, post: { $in: posts.map((p) => p._id) } })
    .select('post viewedAt')
    .lean()
  const viewedAt = new Map(views.map((view) => [String(view.post), view.viewedAt]))
  return new Set(
    posts
      .filter((post) => viewedAt.get(String(post._id)) >= lastChangedAt(post))
      .map((post) => String(post._id))
  )
}

// Xem danh sách tin mới, Lọc và tìm kiếm, Xem tin hot
const listPublicPosts = async (params, viewer = null) => {
  const now = Date.now()
  const { type, category, area, q, sort = 'new', page = 1, limit = 12 } = params

  const conditions = [publicCondition(now), ...eventTimeConditions(params, now)]
  if (sort === 'hot') conditions.push({ createdAt: { $gte: new Date(now - HOT_WINDOW_MS) } })
  if (type) conditions.push({ type })
  if (area) conditions.push({ area })
  if (category) conditions.push({ category: await findCategoryId(category) })
  if (q) conditions.push(await searchCondition(q))

  // Người dùng đã đăng nhập không thấy bài của người mình đã chặn
  if (viewer) {
    const blocked = await UserBlock.find({ blocker: viewer._id }).distinct('blocked')
    if (blocked.length) conditions.push({ owner: { $nin: blocked } })
  }

  const filter = { $and: conditions }
  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('category', 'slug name icon')
      .populate('owner', 'username avatarUrl')
      .lean(),
  ])

  const [cards, seen] = await Promise.all([
    withViewerState(posts.map(toPostCard), viewer),
    seenPostIds(posts, viewer),
  ])

  return {
    items: viewer
      ? cards.map((card) => ({
          ...card,
          viewer: { ...card.viewer, seen: seen.has(String(card.id)) },
        }))
      : cards,
    page,
    limit,
    total,
    hasMore: page * limit < total,
  }
}

const postNotFound = () => new ApiError(404, POST_NOT_FOUND, undefined, 'POST_NOT_FOUND')

// Dữ liệu trang chi tiết. Vẫn không trả vị trí chính xác (chỉ vị trí đã làm lệch), đồ bên trong
// (dùng để xác minh chủ sở hữu), lý do ẩn hay email của người đăng
const toPostDetail = (post, comments, viewer) => ({
  id: post._id,
  slug: post.slug,
  type: post.type,
  status: post.status,
  category: post.category
    ? { slug: post.category.slug, name: post.category.name, icon: post.category.icon }
    : null,
  title: post.title,
  description: post.description,
  // Thuộc tính hoặc giá trị đã bị Admin xoá thì bỏ qua
  attributes: post.attributes
    .filter((item) => item.attribute && item.attributeValue)
    .map((item) => ({ name: item.attribute.name, value: item.attributeValue.value })),
  images: [...post.images].sort((a, b) => a.order - b.order).map((image) => image.url),
  area: post.area,
  placeName: post.placeName,
  placeNameTo: post.placeNameTo ?? '',
  locType: post.locType,
  location: post.locPublic
    ? { type: post.locPublic.type, coordinates: post.locPublic.coordinates }
    : null,
  timeFrom: post.timeFrom,
  timeTo: post.timeTo,
  createdAt: post.createdAt,
  author: post.owner
    ? {
        ...toAuthor(post.owner),
        reputationScore: post.owner.reputationScore,
        returnCount: post.owner.returnCount,
      }
    : null,
  counts: {
    likes: post.likeCount ?? 0,
    comments: post.commentCount ?? 0,
    views: post.viewCount ?? 0,
  },
  comments: comments.map((comment) => ({
    id: comment._id,
    body: comment.body,
    editedAt: comment.editedAt ?? null,
    createdAt: comment.createdAt,
    author: toAuthor(comment.user),
  })),
  // Trạng thái của người đang xem để hiện đúng các nút: Thích, Lưu bài, Theo dõi;
  // chủ bài thấy Sửa/Xóa/Đóng bài thay cho "Đây là đồ của tôi" và Báo cáo
  viewer,
})

// Số gợi ý ghép cặp và hội thoại chưa trao trả xong của từng bài, để cảnh báo trước khi xoá
const activeTalksOf = async (postIds) => {
  const [matches, conversations] = await Promise.all([
    MatchSuggestion.find({
      $or: [{ postLost: { $in: postIds } }, { postFound: { $in: postIds } }],
      state: { $in: ACTIVE_MATCH_STATES },
    })
      .select('postLost postFound')
      .lean(),
    Conversation.find({
      kind: 'trade',
      post: { $in: postIds },
      status: 'open',
      $nor: [{ confirmedLost: true, confirmedFound: true }],
    })
      .select('post')
      .lean(),
  ])
  const counts = new Map(postIds.map((id) => [String(id), 0]))
  const add = (id) => counts.has(String(id)) && counts.set(String(id), counts.get(String(id)) + 1)
  matches.forEach((match) => [match.postLost, match.postFound].forEach(add))
  conversations.forEach((conversation) => add(conversation.post))
  return counts
}

// Lý do Moderator từ chối gần nhất
const rejectReasonOf = (post) =>
  post.status === 'rejected'
    ? (post.statusHistory?.findLast((item) => item.status === 'rejected')?.note ?? '')
    : ''

// Quyền quản lý bài của chủ bài (Sửa, Đóng bài, Xóa) và lưu ý trạng thái
const ownerControls = (post, activeTalks) => ({
  canEdit: EDITABLE_STATUSES.includes(post.status),
  canClose: CLOSABLE_STATUSES.includes(post.status),
  activeTalks,
  isHidden: post.isHidden,
  rejectReason: rejectReasonOf(post),
})

// Trạng thái Thích/Lưu/Theo dõi của người đang xem, Guest thì đều là false
const viewerState = async (post, viewer, isOwner) => {
  if (!viewer) return { isOwner: false, liked: false, saved: false, following: false }
  const where = { user: viewer._id, post: post._id }
  const [liked, saved, following, talks] = await Promise.all([
    PostLike.exists(where),
    SavedPost.exists(where),
    PostFollow.exists(where),
    isOwner ? activeTalksOf([post._id]) : null,
  ])
  return {
    isOwner,
    liked: Boolean(liked),
    saved: Boolean(saved),
    following: Boolean(following),
    ...(isOwner && { manage: ownerControls(post, talks.get(String(post._id))) }),
  }
}

// Chỉ tính lượt xem của thành viên, mỗi người tối đa một lượt trong 24 giờ
const recordView = async (postId, viewer) => {
  if (!viewer) return false
  const now = new Date()
  const key = { viewer: viewer._id, post: postId }
  try {
    await PostView.updateOne(
      { ...key, countedAt: { $lte: new Date(now - VIEW_COUNT_GAP_MS) } },
      { $set: { viewedAt: now, countedAt: now } },
      { upsert: true }
    )
    return true
  } catch (error) {
    if (error.code !== 11000) throw error
    await PostView.updateOne(key, { $set: { viewedAt: now } })
    return false
  }
}

// Chi tiết bài theo loại tin và slug (/mat-do/<slug>). Người khác chỉ xem bài công khai,
// chủ bài xem được bài của mình ở mọi trạng thái (vd quay lại bài sau khi sửa)
const getPostDetail = async ({ type, slug }, viewer = null) => {
  const post = await Post.findOne({ type, slug })
    .populate('category', 'slug name icon')
    .populate('owner', 'username avatarUrl reputationScore returnCount')
    .populate('attributes.attribute', 'name')
    .populate('attributes.attributeValue', 'value')
    .populate({ path: 'statusHistory.changedBy', select: 'username role' })
    .lean()
  if (!post) throw postNotFound()

  const isOwner = Boolean(viewer && post.owner?._id.equals(viewer._id))
  const isBackofficeViewer = ['admin', 'moderator'].includes(viewer?.role)
  if (!isOwner && !isBackofficeViewer && !isPublic(post, Date.now())) throw postNotFound()
  // Người dùng đã chặn người đăng thì coi như bài không tồn tại, giống danh sách công khai
  const blocked =
    viewer && !isBackofficeViewer
      ? await UserBlock.find({ blocker: viewer._id }).distinct('blocked')
      : []
  if (!isBackofficeViewer && post.owner && blocked.some((id) => id.equals(post.owner._id))) {
    throw postNotFound()
  }

  // Chủ bài tự xem bài của mình không tính lượt xem
  if (!isOwner && !isBackofficeViewer && (await recordView(post._id, viewer))) {
    await Post.updateOne(
      { _id: post._id },
      { $inc: { viewCount: 1, hotScore: Post.hotScoreDelta({ views: 1 }) } }
    )
    post.viewCount += 1
  }

  const [comments, viewerInfo] = await Promise.all([
    // Cũ trước để đọc theo mạch trao đổi; ẩn bình luận của người mình đã chặn
    Comment.find({ post: post._id, ...(blocked.length && { user: { $nin: blocked } }) })
      .sort({ createdAt: 1, _id: 1 })
      .limit(DETAIL_COMMENTS_MAX)
      .populate('user', 'username avatarUrl')
      .lean(),
    viewerState(post, viewer, isOwner),
  ])

  const detail = toPostDetail(post, comments, viewerInfo)
  // Chủ bài và Moderator xem được cả bài chưa công khai, nhưng chỉ bài công khai mới bình luận được
  detail.isPublic = isPublic(post, Date.now())
  if (isOwner || isBackofficeViewer) {
    detail.statusHistory = (post.statusHistory || []).map(
      ({ status, note, changedAt, changedBy }) => ({
        status,
        note: note || '',
        changedAt,
        changedBy: changedBy?.username || null,
      })
    )
  }
  return detail
}

// ----- Đăng bài mất đồ / nhặt được

// Đoạn đường quá ngắn thì nên dùng ghim, quá dài thì không còn giúp khoanh vùng
const ROAD_MIN_M = 20
const ROAD_MAX_M = 5000

const invalidField = (field, message, code) =>
  new ApiError(422, message, [{ field, message }], code)

const aliasKey = (value) =>
  String(value ?? '')
    .normalize('NFC')
    .toLocaleLowerCase('vi-VN')
    .replace(/\s+/g, ' ')
    .trim()

const isObjectId = (value) => /^[a-f\d]{24}$/i.test(String(value))

// Danh mục còn tồn tại, mỗi thuộc tính thuộc đúng danh mục và chỉ chọn một giá trị của chính nó,
// đủ thuộc tính bắt buộc, đồ bên trong nằm trong checklist của danh mục
const resolveClassification = async ({ category: slug, attributes = [], contents = [] }) => {
  let category = await Category.findOne({ slug, isActive: { $ne: false } })
    .select('_id contentItems')
    .lean()
  if (!category) {
    const key = aliasKey(slug)
    const aliases = await Alias.find({ attribute: null, attributeValue: null })
      .select('category term')
      .lean()
    const categoryIds = [
      ...new Set(
        aliases
          .filter((alias) => aliasKey(alias.term) === key)
          .map((alias) => String(alias.category))
      ),
    ]
    const matches = categoryIds.length
      ? await Category.find({ _id: { $in: categoryIds }, isActive: { $ne: false } })
          .select('_id contentItems')
          .lean()
      : []
    if (matches.length > 1) {
      throw invalidField('category', 'Alias danh mục khớp với nhiều danh mục.')
    }
    category = matches[0] ?? null
  }
  if (!category) {
    throw invalidField('category', 'Danh mục này không còn tồn tại.', 'CATEGORY_NOT_FOUND')
  }

  const categoryAttributes = await CategoryAttribute.find({ category: category._id })
    .select('_id name isRequired')
    .lean()
  const attributeById = new Map(categoryAttributes.map((item) => [String(item._id), item]))
  const chosen = new Set()
  for (const { attribute: attributeId } of attributes) {
    const attribute = attributeById.get(attributeId)
    if (!attribute) throw invalidField('attributes', 'Thuộc tính không thuộc danh mục đã chọn.')
    if (chosen.has(attributeId)) {
      throw invalidField('attributes', `Thuộc tính "${attribute.name}" chỉ được chọn một giá trị.`)
    }
    chosen.add(attributeId)
  }

  const aliasTerms = [
    ...new Set(
      attributes
        .filter((item) => !isObjectId(item.value))
        .map((item) => aliasKey(item.value))
        .filter(Boolean)
    ),
  ]
  const aliasTermSet = new Set(aliasTerms)
  const valueAliases = aliasTerms.length
    ? await Alias.find({ category: category._id, attributeValue: { $ne: null } })
        .select('term attributeValue')
        .lean()
    : []
  const valueIdsByAlias = new Map()
  for (const alias of valueAliases) {
    const key = aliasKey(alias.term)
    if (!aliasTermSet.has(key)) continue
    const valuesForAlias = valueIdsByAlias.get(key) ?? []
    valuesForAlias.push(String(alias.attributeValue))
    valueIdsByAlias.set(key, valuesForAlias)
  }

  const requestedValueIds = attributes.flatMap((item) => {
    if (isObjectId(item.value)) return [String(item.value).toLowerCase()]
    return valueIdsByAlias.get(aliasKey(item.value)) ?? []
  })
  const values = requestedValueIds.length
    ? await AttributeValue.find({ _id: { $in: requestedValueIds } })
        .select('_id attribute')
        .lean()
    : []
  const valueById = new Map(values.map((item) => [String(item._id), item]))
  const resolvedValues = []
  for (const { attribute: attributeId, value } of attributes) {
    const candidates = isObjectId(value)
      ? [String(value).toLowerCase()]
      : [...new Set(valueIdsByAlias.get(aliasKey(value)) ?? [])].filter(
          (valueId) => String(valueById.get(valueId)?.attribute) === attributeId
        )
    if (candidates.length > 1) {
      const { name } = attributeById.get(attributeId)
      throw invalidField(
        'attributes',
        `Alias "${value}" khớp với nhiều giá trị của thuộc tính "${name}".`
      )
    }
    const valueId = candidates[0]
    if (!valueId || String(valueById.get(valueId)?.attribute) !== attributeId) {
      const { name } = attributeById.get(attributeId)
      throw invalidField('attributes', `Giá trị của thuộc tính "${name}" không hợp lệ.`)
    }
    resolvedValues.push(valueId)
  }

  const missing = categoryAttributes.find(
    (item) => item.isRequired && !chosen.has(String(item._id))
  )
  if (missing) throw invalidField('attributes', `Chọn ${missing.name.toLocaleLowerCase('vi')}.`)

  const uniqueContents = [...new Set(contents)]
  const unknownItem = uniqueContents.find((item) => !category.contentItems.includes(item))
  if (unknownItem) {
    throw invalidField('contents', `"${unknownItem}" không có trong danh sách của danh mục này.`)
  }

  return {
    categoryId: category._id,
    attributes: attributes.map((item, index) => ({
      attribute: item.attribute,
      attributeValue: resolvedValues[index],
    })),
    contents: uniqueContents,
  }
}

// Khu vực lấy theo toạ độ (VietMap), không theo lựa chọn của người dùng, để bài ghim ở Quận 7
// không bị lọc nhầm vào Quận 10. Chỉ dùng khu vực người dùng chọn khi không xác định được
// (VietMap gián đoạn, hoặc quận không có trong danh sách khu vực)
const areaOf = (located, chosen) => located?.area || chosen

// Vị trí chính xác chỉ dùng để ghép cặp. Vị trí công khai của điểm bị làm lệch 150-250 m;
// đoạn đường vốn đã là một vùng rộng nên hiển thị nguyên đoạn, khu vực theo điểm đầu.
// Địa điểm công khai cũng lấy theo toạ độ (người dùng không nhập tay): ghim bỏ số nhà; đoạn đường
// giữ đầy đủ số nhà vì hai đầu là mốc trên đường phố. Chọn từ kết quả tìm địa chỉ thì giữ tên
// địa danh đã chọn (reverse của toạ độ chỉ ra địa chỉ gần nhất).
// Không lấy được địa chỉ (VietMap gián đoạn) thì để trống, bài chỉ hiện khu vực
const resolveLocation = async ({ mode, area, placeName = '', point, road }) => {
  if (mode === 'road') {
    const length = distanceMeters(road[0], road[1])
    if (length < ROAD_MIN_M || length > ROAD_MAX_M) {
      throw invalidField(
        'location',
        `Đoạn đường phải dài từ ${ROAD_MIN_M} m đến ${ROAD_MAX_M / 1000} km.`
      )
    }
    const [start, end] = await Promise.all(
      road.map(({ lat, lng }) => vietmapService.ensureInHcm(lat, lng))
    )
    const line = toGeoLine(road)
    return {
      area: areaOf(start, area),
      placeName: start?.detail ?? '',
      placeNameTo: end?.detail ?? '',
      locType: 'road_segment',
      locExact: line,
      locPublic: line,
    }
  }

  const located = await vietmapService.ensureInHcm(point.lat, point.lng)
  return {
    area: areaOf(located, area),
    placeName: mode === 'address' && placeName ? placeName : (located?.place ?? ''),
    placeNameTo: '',
    locType: 'point',
    locExact: toGeoPoint(point),
    locPublic: toGeoPoint(blurPoint(point)),
  }
}

// Đáp án đúng chỉ lưu dạng HMAC của _id phương án (NF02)
const buildChallenge = (postId, { text, options, correct }) => {
  const challenge = new VerificationChallenge({
    post: postId,
    question: text,
    options: options.map((option) => ({ text: option })),
  })
  challenge.correctOptionHash = hashAnswer(challenge._id, challenge.options[correct]._id)
  return challenge
}

const CODE_RETRIES = 10

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Hai bài lưu cùng lúc có thể trùng mã hoặc slug: xoá để cấp lại rồi lưu lại
const saveWithFreshCode = async (post) => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await post.save()
    } catch (error) {
      const field = Object.keys(error.keyPattern ?? {})[0]
      if (error.code !== 11000 || !['code', 'slug'].includes(field) || attempt >= CODE_RETRIES) {
        throw error
      }
      post[field] = undefined
      await wait(Math.random() * 20 * attempt)
    }
  }
}

// input là dữ liệu đã qua createPostRules (matchedData), files là ảnh multer giữ trong bộ nhớ.
// Kiểm tra hết dữ liệu và vị trí trước, ảnh tải lên Cloudinary sau cùng để không phải xoá ảnh
// khi dữ liệu sai. Lưu thất bại thì xoá bài, câu hỏi và ảnh đã tải lên
const createPost = async (input, owner, files = []) => {
  const { categoryId, attributes, contents } = await resolveClassification(input)
  const location = await resolveLocation(input.location)
  const { from, to } = vnTimeRange(input.date, input.dayPart)

  const uploaded = files.length ? await imageService.uploadPostImages(files) : []
  const post = new Post({
    owner: owner._id,
    type: input.type,
    category: categoryId,
    title: input.title,
    description: input.description ?? '',
    timeFrom: from,
    // Ban đêm hôm nay kéo sang sáng mai: không ghi thời điểm chưa tới
    timeTo: new Date(Math.min(to.getTime(), Date.now())),
    ...location,
    attributes,
    contents,
    images: uploaded.map((image, order) => ({ url: image.url, order })),
    status: 'pending',
    statusHistory: [{ status: 'pending', changedBy: owner._id }],
  })

  try {
    await saveWithFreshCode(post)
    // Bỏ qua câu hỏi (question null) thì matchedData vẫn có object rỗng, nên dựa vào text
    if (input.type === 'found' && input.question?.text) {
      await buildChallenge(post._id, input.question).save()
    }
  } catch (error) {
    await Promise.all([
      post.isNew ? null : Post.deleteOne({ _id: post._id }),
      uploaded.length ? imageService.deleteImages(uploaded.map((image) => image.publicId)) : null,
    ])
    throw error
  }

  // Đăng bài thành công thì xoá bản nháp. Bài đã lưu rồi nên lỗi ở bước này
  // chỉ ghi log, không làm hỏng lần đăng bài
  try {
    await PostDraft.deleteOne({ user: owner._id })
  } catch (error) {
    logError('post-draft-delete', error)
  }

  await notifyPendingPost(post._id)

  // Chỉ trả định danh để frontend điều hướng, bài đang chờ duyệt nên chưa có trang công khai
  return {
    id: post._id,
    code: post.code,
    slug: post.slug,
    type: post.type,
    status: post.status,
  }
}

module.exports = {
  ACTIVE_MATCH_STATES,
  EDITABLE_STATUSES,
  CLOSABLE_STATUSES,
  listPublicPosts,
  getPostDetail,
  toPostCard,
  publicCondition,
  isPublic,
  withViewerState,
  toAuthor,
  createPost,
  postNotFound,
  invalidField,
  resolveClassification,
  resolveLocation,
  buildChallenge,
  activeTalksOf,
  rejectReasonOf,
  ownerControls,
}
