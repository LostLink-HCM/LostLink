export const REJECT_REASONS = [
  'Nội dung Spam / Quảng cáo',
  'Hình ảnh không hợp lệ / Phản cảm',
  'Nghi ngờ thông tin giả mạo/lừa đảo',
  'Nội dung sai mục đích nền tảng',
]
export const SEVERITY_LABELS = { high: 'Nghiêm trọng', medium: 'Cảnh báo', low: 'Thấp' }
export const REPORT_ACTIONS = {
  warn: {
    label: 'Cảnh cáo',
    icon: 'warning',
    tone: 'warning',
    description: 'Cảnh cáo người dùng về nội dung bị báo cáo.',
  },
  hide: {
    label: 'Ẩn bài',
    icon: 'eyeOff',
    tone: 'warning',
    description: 'Ẩn bài đăng bị báo cáo khỏi cộng đồng.',
  },
  lock: {
    label: 'Khóa tài khoản',
    icon: 'lock',
    tone: 'danger',
    description: 'Khóa tài khoản bị báo cáo.',
  },
  dismiss: {
    label: 'Bỏ qua',
    icon: 'check',
    tone: 'success',
    description: 'Đóng report vì không phát hiện vi phạm.',
  },
}
