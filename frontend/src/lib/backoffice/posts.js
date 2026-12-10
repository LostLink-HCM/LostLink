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

// So sánh ngày theo lịch, không đổi múi giờ.
export function postDateKey(dateTime) {
  const [day, month, year] = dateTime.split(' ')[0].split('/')
  return `${year}-${month}-${day}`
}

// Hiển thị giờ trước ngày: '09/12/2026 21:41' → '21:41 09/12/2026'. Chuỗi không có giờ thì giữ nguyên
export function timeFirst(dateTime) {
  const [date, time] = dateTime.split(' ')
  return time ? `${time} ${date}` : dateTime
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
