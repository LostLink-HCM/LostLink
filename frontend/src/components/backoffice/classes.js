export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

// Phần tử dùng class này gắn thêm data-highlighted để test kiểm tra mà không phụ thuộc màu
export const linkedHighlight = 'bg-[#fff9db] hover:bg-[#fff9db]'

// Màu chữ theo vai trò, cùng màu thẻ vai trò ở trang người dùng
export const roleTextTones = {
  user: 'text-ink-secondary',
  moderator: 'text-primary',
  admin: 'text-info',
}

export const cx = (...classes) => classes.filter(Boolean).join(' ')
