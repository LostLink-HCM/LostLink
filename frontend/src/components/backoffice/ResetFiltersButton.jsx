import Icon from '../common/Icon'
import { cx, focusRing } from './classes'

// Nút đặt lại bộ lọc của thanh công cụ trên các trang có bảng. Chỉ hiện khi đang lọc
// Không lọc thì để trống nhưng giữ nguyên chỗ, để nút hiện ra không làm xô các ô lọc bên cạnh
export default function ResetFiltersButton({ count, label, onClick, className }) {
  if (!count) return <span aria-hidden="true" className="h-9 w-16 shrink-0" />

  return (
    <button
      type="button"
      aria-label={label}
      title="Đặt lại"
      className={cx(
        'group inline-flex h-9 w-16 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-tone/35 bg-tone/6 text-tone transition-colors hover:border-tone hover:bg-tone hover:text-white',
        focusRing,
        className
      )}
      onClick={onClick}
    >
      <Icon name="reset" size={17} />
      <span
        aria-hidden="true"
        className="grid h-5 min-w-5 place-items-center rounded-full bg-tone px-1 text-[11px] leading-none font-bold text-white transition-colors group-hover:bg-white group-hover:text-tone"
      >
        {count}
      </span>
    </button>
  )
}
