export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

// Phần tử dùng class này gắn thêm data-highlighted để test kiểm tra mà không phụ thuộc màu
export const linkedHighlight = 'bg-[#fff9db] hover:bg-[#fff9db]'

export const cx = (...classes) => classes.filter(Boolean).join(' ')
