const { logError } = require('../utils/safeErrorLog')
const { Category, Post, User, UserFollow } = require('../models')
const ApiError = require('../utils/ApiError')
const { notifyAreaSubscribers } = require('./areaService')
const { runMatching } = require('./matchingService')
const { notify } = require('./notificationService')
const { suppressPendingPost } = require('./backofficeNotificationEvents')
const { emitReviewQueueChanged } = require('./moderatorReviewQueueEvents')
const { escapeRegex, lowercaseText, normalizeText } = require('../utils/text')
const { endOfVnDay, startOfVnDay } = require('../utils/vnTime')
const { updatePostWithAudit } = require('./postAuditService')
const { assertAvailableForMutation } = require('./backofficeActionLockService')
const { postSortOrder } = require('../utils/postSort')

const categoryNotFound = () =>
  new ApiError(
    422,
    'Danh mục này không còn tồn tại.',
    [{ field: 'category', message: 'Danh mục này không còn tồn tại.' }],
    'CATEGORY_NOT_FOUND'
  )

const resolveCategory = async (slug) => {
  if (!slug) return null
  const category = await Category.findOne({ slug }).select('_id').lean()
  if (!category) throw categoryNotFound()
  return category._id
}

const addDateFilter = (filter, { from, to }) => {
  if (!from && !to) return
  filter.createdAt = {
    ...(from && { $gte: startOfVnDay(from) }),
    ...(to && { $lte: endOfVnDay(to) }),
  }
}

const addSearchFilter = async (filter, q) => {
  if (!q) return

  const escaped = escapeRegex(q)
  const matchingOwners = await User.find({ username: { $regex: escaped, $options: 'i' } })
    .select('_id')
    .lean()
  const matchingCategories = await Category.find({
    $or: [
      { name: { $regex: escaped, $options: 'i' } },
      { slug: { $regex: escaped, $options: 'i' } },
    ],
  })
    .select('_id')
    .lean()

  const conditions = [
    { searchText: { $regex: escapeRegex(normalizeText(q)) } },
    { searchTextVi: { $regex: escapeRegex(lowercaseText(q)) } },
    { code: { $regex: escaped, $options: 'i' } },
  ]
  if (matchingOwners.length)
    conditions.push({ owner: { $in: matchingOwners.map((user) => user._id) } })
  if (matchingCategories.length) {
    conditions.push({ category: { $in: matchingCategories.map((category) => category._id) } })
  }
  filter.$or = conditions
}

const toReviewPost = (post) => ({
  id: String(post._id),
  code: post.code,
  slug: post.slug,
  title: post.title,
  type: post.type,
  status: post.status,
  category: post.category
    ? { id: String(post.category._id), slug: post.category.slug, name: post.category.name }
    : null,
  author: post.owner
    ? {
        id: String(post.owner._id),
        username: post.owner.username,
        avatarUrl: post.owner.avatarUrl || null,
        reputationScore: post.owner.reputationScore,
      }
    : null,
  area: post.area,
  placeName: post.placeName,
  timeFrom: post.timeFrom,
  timeTo: post.timeTo,
  createdAt: post.createdAt,
  coverImage: post.images?.[0]?.url ?? null,
  imageCount: post.images?.length ?? 0,
})

const listPendingPosts = async ({ type, category, area, from, to, q, sort }) => {
  const filter = { status: 'pending' }

  if (type) filter.type = type
  if (area) filter.area = area
  if (category) filter.category = await resolveCategory(category)
  addDateFilter(filter, { from, to })
  await addSearchFilter(filter, q)

  const posts = await Post.find(filter)
    .sort(postSortOrder(sort))
    .populate('category', 'slug name icon')
    .populate('owner', 'username avatarUrl reputationScore')
    .lean()

  return { items: posts.map(toReviewPost), total: posts.length }
}

const getPendingPostDetails = async (id) => {
  const post = await Post.findOne({ _id: id, status: 'pending' })
    .populate('category', 'slug name icon')
    .populate('owner', 'username avatarUrl reputationScore')
    .lean()

  if (!post) {
    throw new ApiError(
      404,
      'Bài chờ duyệt không tồn tại hoặc đã được xử lý.',
      undefined,
      'PENDING_POST_NOT_FOUND'
    )
  }

  return {
    ...toReviewPost(post),
    description: post.description,
    locType: post.locType,
    placeNameTo: post.placeNameTo || '',
    images: [...(post.images ?? [])].sort((a, b) => a.order - b.order).map((image) => image.url),
  }
}

// Bài đã duyệt dù ghép cặp hay cảnh báo khu vực lỗi, lỗi chỉ ghi log
const afterApproved = async (postId) => {
  const results = await Promise.allSettled([runMatching(postId), notifyAreaSubscribers(postId)])
  for (const result of results) {
    if (result.status === 'rejected') logError('post-approval-followup', result.reason)
  }
}

const changePendingPostStatus = async ({ id, moderator, status, note = '' }) => {
  await assertAvailableForMutation({ resourceType: 'post', resourceId: id, actor: moderator })
  const moderatorId = moderator._id
  const changedAt = new Date()
  const post = await updatePostWithAudit({
    filter: { _id: id, status: 'pending' },
    actor: moderator,
    action: status === 'searching' ? 'approve' : 'reject',
    reason: note,
    fields: ['status'],
    changedAt,
    update: {
      $set: { status },
      $push: {
        statusHistory: {
          status,
          changedBy: moderatorId,
          note,
          changedAt,
        },
      },
    },
  })

  if (!post) {
    const exists = await Post.exists({ _id: id })
    if (!exists) {
      throw new ApiError(404, 'Bài đăng không tồn tại.', undefined, 'POST_NOT_FOUND')
    }
    throw ApiError.conflict('Bài đăng không còn ở trạng thái chờ duyệt.', 'POST_NOT_PENDING')
  }

  emitReviewQueueChanged({ postId: post._id, status, actorId: moderatorId })
  await suppressPendingPost(post._id)

  // Báo kết quả duyệt cho chủ bài, bị từ chối thì kèm lý do
  await notify([post.owner], {
    type: status === 'searching' ? 'post_approved' : 'post_rejected',
    actor: moderatorId,
    refType: 'Post',
    refId: post._id,
    text: status === 'searching' ? post.title : note,
  })

  if (status === 'searching') {
    const firstApproval =
      post.statusHistory.filter((entry) => entry.status === 'searching').length === 1
    if (firstApproval) {
      const followers = await UserFollow.find({ following: post.owner }).distinct('follower')
      await notify(followers, {
        type: 'following_post',
        actor: post.owner,
        refType: 'Post',
        refId: post._id,
        text: post.title,
      })
    }
    await afterApproved(post._id)
  }

  return { id: String(post._id), code: post.code, status: post.status }
}

const approvePendingPost = (id, moderator) =>
  changePendingPostStatus({ id, moderator, status: 'searching' })

const rejectPendingPost = (id, moderator, reason) =>
  changePendingPostStatus({ id, moderator, status: 'rejected', note: reason })

module.exports = {
  listPendingPosts,
  getPendingPostDetails,
  approvePendingPost,
  rejectPendingPost,
}
