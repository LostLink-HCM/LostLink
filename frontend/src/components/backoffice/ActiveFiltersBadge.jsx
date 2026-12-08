import { createPortal } from 'react-dom'
import Icon from '../common/Icon'
import { cx, focusRing } from './classes'
import { useHeaderSlot } from './headerSlot'

// Thanh bộ lọc khuất khi cuộn xuống thì nhắc trên thanh tiêu đề trang là danh sách đang được lọc.
// Bấm nhãn để hiện lại thanh bộ lọc, bấm × để xóa bộ lọc
export default function ActiveFiltersBadge({ visible, items, onReveal, onClear }) {
  const slot = useHeaderSlot()
  if (!slot || !visible || !items.length) return null

  const summary = items.join(', ')
  return createPortal(
    <div className="hidden min-w-0 items-center gap-0.5 rounded-full border border-tone/20 bg-tone/6 py-0.5 pr-0.5 pl-1 text-caption text-tone lg:flex">
      <button
        type="button"
        title={`Đang lọc: ${summary}. Bấm để hiện bộ lọc`}
        className={cx(
          'flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full py-0.5 pr-1.5 pl-2 hover:bg-tone/8',
          focusRing
        )}
        onClick={onReveal}
      >
        <Icon name="filter" size={14} className="shrink-0" />
        <span className="shrink-0 font-semibold">Đang lọc:</span>
        <span className="max-w-[26rem] truncate">{summary}</span>
      </button>
      <button
        type="button"
        aria-label="Xóa bộ lọc"
        title="Xóa bộ lọc"
        className={cx(
          'grid size-6 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-tone/12',
          focusRing
        )}
        onClick={onClear}
      >
        <Icon name="close" size={13} />
      </button>
    </div>,
    slot
  )
}
