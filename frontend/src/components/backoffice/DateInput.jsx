import { useEffect, useRef, useState } from 'react'
import FloatingPanel from '../common/FloatingPanel'
import Icon from '../common/Icon'
import MiniCalendar from '../common/MiniCalendar'
import { toDisplayDate, toIsoDate } from '../../lib/backoffice/dateInput'
import { cx, focusRing } from './classes'

// Ô ngày gõ tay dd/mm/yyyy, bấm icon thì lịch nổi lên. Chỉ báo ra ngoài ngày hợp lệ, không quá hôm nay;
// gõ sai hoặc chọn ngày tương lai thì báo lỗi qua onErrorChange ('format' | 'future' | '').
// Khung cha đổi key khi value đổi để ô dựng lại theo giá trị mới. rangeFrom/rangeTo: tô khoảng đang chọn trên lịch
export default function DateInput({
  id,
  value,
  onChange,
  today,
  min,
  max,
  rangeFrom,
  rangeTo,
  calendarLabel,
  ariaLabel,
  invalid = false,
  describedBy,
  onErrorChange,
  className,
  style,
}) {
  const [draft, setDraft] = useState(() => toDisplayDate(value))
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const anchorRef = useRef(null)
  const calendarRef = useRef(null)
  const buttonRef = useRef(null)
  const calendarId = `${id}-calendar`
  const latest = max && max < today ? max : today

  const reportError = (kind) => {
    setError(kind)
    onErrorChange?.(kind)
  }

  const updateDraft = (next) => {
    setDraft(next)
    if (!next) {
      reportError('')
      onChange('')
      return
    }
    const parsed = toIsoDate(next)
    if (!parsed) return
    if (parsed > today) {
      reportError('future')
      return
    }
    setDraft(toDisplayDate(parsed))
    reportError('')
    onChange(parsed)
  }

  const closeCalendar = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const pick = (next) => {
    setOpen(false)
    setDraft(toDisplayDate(next))
    reportError('')
    onChange(next)
    // Khung cha có thể dựng lại ô sau khi đổi giá trị, nên tìm lại theo id để trả focus
    requestAnimationFrame(() => document.getElementById(id)?.focus())
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      const inside = [anchorRef, calendarRef].some((ref) => ref.current?.contains(e.target))
      if (!inside) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  return (
    <span ref={anchorRef} className="relative block">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder="dd/mm/yyyy"
        value={draft}
        onChange={(event) => updateDraft(event.target.value)}
        onBlur={() => {
          if (draft && !toIsoDate(draft)) reportError('format')
        }}
        aria-label={ariaLabel}
        aria-invalid={Boolean(error) || invalid || undefined}
        aria-describedby={describedBy}
        style={style}
        className={className}
      />
      <button
        ref={buttonRef}
        type="button"
        aria-label={calendarLabel}
        aria-expanded={open}
        aria-controls={open ? calendarId : undefined}
        className={cx(
          'absolute top-1/2 right-0 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-r-lg border-0 bg-transparent transition-colors hover:text-primary',
          open ? 'text-primary' : 'text-ink-muted',
          focusRing
        )}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="calendar" size={16} />
      </button>
      {open && (
        <FloatingPanel anchorRef={anchorRef} panelRef={calendarRef}>
          <MiniCalendar
            id={calendarId}
            label={calendarLabel}
            value={value}
            min={min || undefined}
            max={latest}
            rangeFrom={rangeFrom}
            rangeTo={rangeTo}
            onPick={pick}
            onClose={closeCalendar}
          />
        </FloatingPanel>
      )}
    </span>
  )
}
