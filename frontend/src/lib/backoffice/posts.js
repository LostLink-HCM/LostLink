import { formatDateTime } from '../dateTime'

export const STATUS_LABELS = {
  pending: 'Chờ xét duyệt',
  searching: 'Đang tìm',
  contacted: 'Đã liên hệ',
  rejected: 'Đã từ chối',
  returned: 'Đã trao trả',
  closed: 'Đã đóng',
}

const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['searching', 'rejected'],
  searching: ['rejected'],
  contacted: ['rejected'],
  rejected: [],
  returned: [],
  closed: [],
}

export function canTransitionPostStatus(currentStatus, nextStatus) {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false
}

export function getAllowedPostStatusTransitions(currentStatus) {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus] || []
}

export const EMPTY_FILTERS = {
  status: '',
  category: '',
  type: '',
  district: '',
  from: '',
  to: '',
  query: '',
  sort: 'newest',
}

// Thứ tự danh sách bài đăng ở trang quản trị, mặc định mới nhất trước
export const POST_SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'oldest', label: 'Cũ nhất' },
]

// Chỉ gửi sort khi khác mặc định, server tự xếp mới nhất trước
export const sortParam = (sort) => (sort === 'oldest' ? 'oldest' : undefined)

export function validateHideReason(reason = '') {
  if (!reason.trim()) return 'Vui lòng nhập lý do ẩn bài đăng.'
  if (reason.trim().length > 500) return 'Lý do không được vượt quá 500 ký tự.'
  return ''
}

export function setPostHidden(posts, id, hidden, reason = '') {
  if (hidden && validateHideReason(reason)) return posts
  return posts.map((post) =>
    post.id === id ? { ...post, hidden, ...(hidden ? { hiddenReason: reason.trim() } : {}) } : post
  )
}

// '21:41 09/12/2026' → '2026-12-09' để so sánh ngày theo lịch, không đổi múi giờ
export function postDateKey(dateTime) {
  const date = dateTime.split(' ').find((part) => part.includes('/')) || ''
  const [day, month, year] = date.split('/')
  return `${year}-${month}-${day}`
}

export function toBackofficePost(post) {
  const category = post.category || {}
  const author = post.author || {}
  const counts = post.counts || {}
  const place = post.placeNameTo
    ? (post.placeName || '') + ' → ' + post.placeNameTo
    : post.placeName

  return {
    id: post.id,
    postCode: post.code || '',
    slug: post.slug || '',
    detailAvailable: Boolean(post.detailAvailable),
    title: post.title || '',
    category: category.name || '',
    categorySlug: category.slug || '',
    type: post.type,
    status: post.status,
    dateTime: formatDateTime(post.createdAt),
    location: [place, post.area].filter(Boolean).join(', '),
    district: post.area || '',
    author: author.username || '',
    authorAvatar: author.avatarUrl || '',
    reputation: author.reputationScore ?? null,
    desc: post.description || '',
    images: Array.isArray(post.images) ? post.images : post.coverImage ? [post.coverImage] : [],
    statusHistory: Array.isArray(post.statusHistory)
      ? post.statusHistory.map(({ status, note, changedAt, changedBy }) => ({
          status,
          dateTime: formatDateTime(changedAt),
          reason: note || '',
          changedBy: changedBy || 'Hệ thống',
        }))
      : [],
    views: counts.views ?? 0,
    likes: counts.likes ?? 0,
    comments: counts.comments ?? 0,
    saves: counts.saves ?? 0,
    matches: counts.matches ?? 0,
    hidden: Boolean(post.isHidden),
    hiddenReason: post.hiddenReason || '',
    matchingPosts: Array.isArray(post.matchingPosts)
      ? post.matchingPosts.map((match) => ({
          id: match.id,
          score: match.score,
          post: toBackofficePost(match.post),
        }))
      : [],
  }
}

export function hasInvalidRange({ from, to }) {
  return Boolean(from && to && from > to)
}

export function isWithinDateRange(dateTime, filters) {
  if (hasInvalidRange(filters)) return false
  const date = postDateKey(dateTime)
  return (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to)
}

export function filterPosts(posts, filters) {
  if (hasInvalidRange(filters)) return []
  const query = (filters.query || '').trim().toLocaleLowerCase()
  return posts.filter((post) => {
    return (
      ['status', 'category', 'type', 'district'].every(
        (key) => !filters[key] || post[key] === filters[key]
      ) &&
      (!query ||
        `${post.id} ${post.title} ${post.author} ${post.category} ${post.location}`
          .toLocaleLowerCase()
          .includes(query)) &&
      isWithinDateRange(post.dateTime, filters)
    )
  })
}

// Dòng tiêu đề + mỗi bài một dòng
export function postsToRows(posts) {
  return [
    [
      'ID',
      'Tiêu đề',
      'Người đăng',
      'Danh mục',
      'Loại tin',
      'Vị trí',
      'Thời gian',
      'Lượt xem',
      'Bình luận',
      'Ghép nối',
      'Trạng thái',
      'Hiển thị',
    ],
    ...posts.map((p) => [
      p.id,
      p.title,
      p.author,
      p.category,
      p.type === 'lost' ? 'Mất đồ' : 'Nhặt được',
      p.location,
      p.dateTime,
      p.views,
      p.comments,
      p.matches,
      STATUS_LABELS[p.status],
      p.hidden ? 'Đã ẩn' : 'Không ẩn',
    ]),
  ]
}
