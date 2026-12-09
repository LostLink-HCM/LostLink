import { useState } from 'react'
import { cx } from './classes'

const sizes = {
  22: 'size-5.5 text-[9px]',
  28: 'size-7 text-[11px]',
  32: 'size-8 text-caption',
}

// Ảnh đại diện tròn nhỏ của người dùng trong bảng. Chưa có ảnh hoặc ảnh lỗi thì hiện hai chữ
// đầu của username. Chỉ để nhìn, tên người dùng luôn đi kèm bên cạnh nên alt để trống
export default function UserAvatar({ username, avatarUrl, size = 22, className }) {
  const [failedUrl, setFailedUrl] = useState('')
  const showImage = avatarUrl && failedUrl !== avatarUrl

  return (
    <span
      aria-hidden="true"
      className={cx(
        'grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-soft font-bold text-primary uppercase ring-1 ring-line',
        sizes[size] || sizes[22],
        className
      )}
    >
      {showImage ? (
        <img
          src={avatarUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedUrl(avatarUrl)}
        />
      ) : (
        (username || '?').slice(0, 2)
      )}
    </span>
  )
}
