import { postPath } from './homeFeed'

export const NOTIFICATION_GROUPS = {
  trade: { label: 'Manh mối & liên hệ', short: 'Manh mối', types: ['match', 'contact'] },
  post: { label: 'Bài đăng', types: ['post', 'comment', 'area'] },
  system: { label: 'Hệ thống', types: ['report'] },
}

const quote = (text) => (text ? `“${text}”` : '')
const hiddenPostReason = (text = '') => {
  const legacyMarker = ' của bạn đã bị ẩn. Lý do: '
  const legacyStart = text.startsWith('Bài đăng ') ? text.indexOf(legacyMarker) : -1
  return legacyStart < 0 ? text : text.slice(legacyStart + legacyMarker.length)
}

// Lời hiển thị theo loại thông báo, loại khác dùng đoạn trích server gửi
const DESCRIBE = {
  comment: (item) => ({
    kind: 'comment',
    title: `${item.actor?.username ?? 'Ai đó'} đã bình luận về bài ${quote(item.post?.title)}`,
    body: quote(item.text),
  }),
  like: (item) => ({
    kind: 'comment',
    title: `${item.actor?.username ?? 'Ai đó'} đã thích bài ${quote(item.post?.title)}`,
    body: '',
  }),
  post_approved: (item) => ({
    kind: 'post',
    title: 'Bài của bạn đã được duyệt',
    body: item.post?.title ?? item.text,
  }),
  post_rejected: (item) => ({
    kind: 'post',
    rejected: true,
    title: 'Bài của bạn bị từ chối',
    body: item.text ? `Lý do: ${item.text}` : (item.post?.title ?? ''),
  }),
  post_hidden: (item) => ({
    kind: 'post',
    title: 'Bài của bạn bị ẩn',
    body: item.text ? `Lý do: ${hiddenPostReason(item.text)}` : '',
  }),
  post_unhidden: (item) => ({
    kind: 'post',
    title: 'Bài của bạn đã được hiện lại',
    body: item.post?.title ?? item.text,
  }),
  warning: (item) =>
    item.post
      ? {
          kind: 'post',
          title: 'Bài của bạn bị ẩn',
          body: item.text ? `Lý do: ${hiddenPostReason(item.text)}` : '',
        }
      : item.body
        ? {
            kind: 'report',
            title: item.preview || 'Bạn nhận được cảnh cáo',
            body: `Lý do: ${item.body}`,
          }
        : { kind: 'report', title: item.text || 'Thông báo mới', body: '' },
  moderator_granted: (item) => ({
    kind: 'report',
    title: 'Bạn đã được cấp quyền Moderator',
    body: item.text ? `Lý do: ${item.text}` : '',
  }),
  moderator_revoked: (item) => ({
    kind: 'report',
    title: 'Quyền Moderator của bạn đã bị thu hồi',
    body: item.text ? `Lý do: ${item.text}` : '',
  }),
  category_archived: (item) => ({
    kind: 'post',
    title: 'Danh mục bài đăng đã ngừng sử dụng',
    body: item.text,
  }),
  post_closed: (item) => ({ kind: 'post', title: 'Bài bạn theo dõi đã đóng', body: item.text }),
  returned: (item) => ({
    kind: 'post',
    title: 'Bài bạn theo dõi đã được trao trả',
    body: item.text,
  }),
  post_deleted: (item) => ({
    kind: 'contact',
    title: 'Một bài bạn đang trao đổi đã bị xoá',
    body: item.text,
  }),
  area_post: (item) => ({
    kind: 'area',
    title: 'Có bài mới trong khu vực bạn theo dõi',
    body: item.text,
  }),
  following_post: (item) => ({
    kind: 'post',
    title: `${item.actor?.username ?? 'Người bạn theo dõi'} vừa đăng bài mới`,
    body: item.post?.title ?? item.text,
  }),
  match: (item) => ({ kind: 'match', title: 'Có manh mối mới cho bài của bạn', body: item.text }),
  contact_request: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Ai đó'} muốn trò chuyện về bài ${quote(item.post?.title)}`,
    body: quote(item.text),
  }),
  contact_accepted: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Người đăng'} đã đồng ý trò chuyện`,
    body: item.post?.title ?? item.text,
  }),
  contact_declined: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Người đăng'} đã từ chối yêu cầu trò chuyện`,
    body: item.post?.title ?? item.text,
  }),
  conversation_closed: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Người kia'} đã đóng hội thoại`,
    body: item.text,
  }),
  return_reminder: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Người kia'} đã xác nhận trao trả, bạn xác nhận giúp nhé`,
    body: item.post?.title ?? item.text,
  }),
  trade_reminder: (item) => ({
    kind: 'contact',
    title: 'Món đồ đã được trao trả chưa?',
    body: item.text,
  }),
  trade_ended: (item) => ({
    kind: 'contact',
    title: 'Bài bạn đang liên hệ đã kết thúc',
    body: item.text,
  }),
  counterpart_ask: (item) => ({
    kind: 'contact',
    title: 'Bài của bạn có phải cùng món vừa trao trả?',
    body: item.text,
  }),
  return_completed: (item) => ({
    kind: 'contact',
    title: 'Hai bên đã xác nhận trao trả',
    body: item.post?.title ?? item.text,
  }),
  review: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Ai đó'} đã gửi lời cảm ơn tới bạn`,
    body: quote(item.text),
  }),
  verification_passed: (item) => ({
    kind: 'contact',
    title: `${item.actor?.username ?? 'Ai đó'} đã trả lời đúng câu hỏi xác minh`,
    body: item.post?.title ?? item.text,
  }),
  contact_12h: (item) => ({
    kind: 'contact',
    title: 'Bạn có yêu cầu liên hệ đang chờ',
    body: item.text,
  }),
}

// Thông báo về yêu cầu liên hệ, xác minh: bấm vào mở trang Tin nhắn thay vì bài đăng
const MESSAGE_TYPES = [
  'contact_request',
  'contact_accepted',
  'contact_declined',
  'verification_passed',
  'contact_12h',
  'conversation_closed',
  'return_reminder',
  'trade_reminder',
  'trade_ended',
  'counterpart_ask',
  'return_completed',
]

const KIND_BY_GROUP = { trade: 'contact', post: 'post', system: 'report' }
const GROUP_OF = {
  match: 'trade',
  contact_request: 'trade',
  contact_accepted: 'trade',
  contact_declined: 'trade',
  verification_passed: 'trade',
  conversation_closed: 'trade',
  return_completed: 'trade',
  return_reminder: 'trade',
  trade_reminder: 'trade',
  trade_ended: 'trade',
  counterpart_ask: 'trade',
  review: 'trade',
  contact_12h: 'trade',
  post_unhidden: 'post',
  report_result: 'system',
  report_flagged: 'system',
  moderator_granted: 'system',
  moderator_revoked: 'system',
  warning: 'system',
  badge: 'system',
  tip: 'system',
}

// Nhóm (tab) của một loại thông báo, trùng nhóm của API
export const notificationGroup = (type) => GROUP_OF[type] ?? 'post'

// Icon và màu gradient theo loại thông báo. Loại chưa có ở đây dùng màu của nhóm
const VISUALS = {
  comment: { icon: 'chat', tone: 'from-[#ffd36e] to-[#ffa53d] shadow-[#ffa53d]/30' },
  like: { icon: 'heart', tone: 'from-[#ffa3b8] to-[#ff5c82] shadow-[#ff5c82]/30' },
  post_approved: { icon: 'check', tone: 'from-[#6ee7b4] to-[#22c784] shadow-[#22c784]/30' },
  post_rejected: { icon: 'warning', tone: 'from-[#ffb199] to-[#ff6f4e] shadow-[#ff6f4e]/30' },
  post_hidden: { icon: 'eyeOff', tone: 'from-[#ffb199] to-[#ff6f4e] shadow-[#ff6f4e]/30' },
  post_unhidden: { icon: 'eyeCheck', tone: 'from-[#6ee7b4] to-[#22c784] shadow-[#22c784]/30' },
  category_archived: { icon: 'warning', tone: 'from-[#ffb199] to-[#ff6f4e] shadow-[#ff6f4e]/30' },
  post_closed: { icon: 'lock', tone: 'from-[#c3cbd8] to-[#8e9bb0] shadow-[#8e9bb0]/30' },
  returned: { icon: 'gift', tone: 'from-[#b9adff] to-[#8572ff] shadow-[#8572ff]/30' },
  post_deleted: { icon: 'trash', tone: 'from-[#c3cbd8] to-[#8e9bb0] shadow-[#8e9bb0]/30' },
  match: { icon: 'search', tone: 'from-[#8cc2ff] to-[#4d94ec] shadow-[#4d94ec]/30' },
  area_post: { icon: 'pin', tone: 'from-[#ffa3b8] to-[#ff5c82] shadow-[#ff5c82]/30' },
}
const GROUP_VISUALS = {
  trade: { icon: 'chat', tone: 'from-[#8cc2ff] to-[#4d94ec] shadow-[#4d94ec]/30' },
  post: { icon: 'bell', tone: 'from-[#8cc2ff] to-[#4d94ec] shadow-[#4d94ec]/30' },
  system: { icon: 'shield', tone: 'from-[#c3cbd8] to-[#8e9bb0] shadow-[#8e9bb0]/30' },
}
// Hành động của một người cụ thể thì hiện ảnh đại diện người đó kèm huy hiệu icon
const PERSONAL_TYPES = ['comment', 'like', 'following_post', ...MESSAGE_TYPES]

// Thông báo từ API → dữ liệu NotificationItem
export function describeNotification(item) {
  const described = DESCRIBE[item.type]?.(item) ?? {
    kind: KIND_BY_GROUP[GROUP_OF[item.type] ?? 'post'],
    title: item.text || 'Thông báo mới',
    body: '',
  }
  const post = item.post
  const toMessages = MESSAGE_TYPES.includes(item.type)
  // Thông báo manh mối mở trang Manh mối của bài đó
  const toMatches = item.type === 'match' && post?.available
  const toEdit =
    item.type === 'category_archived' &&
    post?.available &&
    post.id &&
    ['searching', 'pending', 'rejected'].includes(post.status)
  return {
    ...described,
    visual: VISUALS[item.type] ?? GROUP_VISUALS[GROUP_OF[item.type] ?? 'post'],
    person: PERSONAL_TYPES.includes(item.type) ? (item.actor?.username ?? null) : null,
    personAvatar: item.actor?.avatarUrl ?? null,
    id: item.id,
    unread: !item.isRead,
    createdAt: item.createdAt,
    action: toMessages
      ? 'Mở tin nhắn'
      : toMatches
        ? 'Xem manh mối'
        : toEdit
          ? 'Chỉnh sửa bài đăng'
          : post
            ? 'Xem bài'
            : null,
    link: toMessages
      ? { to: '/messages' }
      : toMatches
        ? { to: `/matches?post=${encodeURIComponent(post.slug)}` }
        : toEdit
          ? { to: `/posts/${encodeURIComponent(post.id)}/edit` }
          : post
            ? post.available
              ? { to: postPath(post) }
              : { unavailable: true }
            : null,
  }
}

const dayKey = (value) => new Date(value).toLocaleDateString('vi-VN')

// Nhóm theo ngày: Hôm nay, Hôm qua, ngày cụ thể
export function groupByDay(items, now = Date.now()) {
  const today = dayKey(now)
  const yesterday = dayKey(now - 24 * 60 * 60 * 1000)
  const groups = []
  for (const item of items) {
    const key = dayKey(item.createdAt)
    const label = key === today ? 'Hôm nay' : key === yesterday ? 'Hôm qua' : key
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] })
    groups.at(-1).items.push(item)
  }
  return groups
}
