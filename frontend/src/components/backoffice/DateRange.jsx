import { useId, useLayoutEffect, useRef, useState } from 'react'
import { todayVnKey } from '../../lib/user/homeFeed'
import { DATE_INPUT_ERRORS, DATE_PRESETS, presetRange } from '../../lib/backoffice/dateInput'
import DateInput from './DateInput'
import { cx, focusRing } from './classes'

const LABELS = { from: 'Từ ngày', to: 'Đến ngày' }
const CALENDAR_LABELS = { from: 'Chọn từ ngày trên lịch', to: 'Chọn đến ngày trên lịch' }

function DateFields({ baseId, from, to, onChange, children, inline }) {
  const errorId = `${baseId}-error`
  const inlineLabelRefs = useRef({})
  const [inlineLabelWidths, setInlineLabelWidths] = useState({ from: 0, to: 0 })
  const [inputErrors, setInputErrors] = useState({ from: '', to: '' })
  // Lấy ngày hôm nay (giờ Việt Nam) một lần mỗi lần dựng ô
  const [today] = useState(() => todayVnKey())
  const invalidRange = Boolean(from && to && from > to)
  const inputError = inputErrors.from || inputErrors.to
  const invalid = invalidRange || Boolean(inputError)
  const errorMessage = inputError
    ? DATE_INPUT_ERRORS[inputError]
    : 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.'

  useLayoutEffect(() => {
    if (!inline) return undefined

    const measure = () => {
      setInlineLabelWidths({
        from: inlineLabelRefs.current.from?.offsetWidth || 0,
        to: inlineLabelRefs.current.to?.offsetWidth || 0,
      })
    }
    measure()

    const observer = new ResizeObserver(measure)
    Object.values(inlineLabelRefs.current).forEach((label) => {
      if (label) observer.observe(label)
    })

    return () => observer.disconnect()
  }, [inline])

  const renderInput = (key, props) => (
    <DateInput
      id={`${baseId}-${key}`}
      value={key === 'from' ? from : to}
      onChange={(value) => onChange(key, value)}
      today={today}
      min={key === 'to' ? from : undefined}
      max={key === 'from' ? to : undefined}
      rangeFrom={from}
      rangeTo={to}
      calendarLabel={CALENDAR_LABELS[key]}
      invalid={invalidRange}
      describedBy={invalid ? errorId : undefined}
      onErrorChange={(kind) => setInputErrors((previous) => ({ ...previous, [key]: kind }))}
      {...props}
    />
  )

  if (inline) {
    const labelId = `${baseId}-label`
    const applyPreset = (days) => {
      const range = presetRange(days, today)
      onChange('from', range.from)
      onChange('to', range.to)
    }
    return (
      // Hàng riêng cho thời gian: nhãn, nút chọn nhanh, hai ô ngày, rồi tới các nút của trang
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2.5">
        <span id={labelId} className="text-small font-semibold text-ink-secondary">
          Thời gian
        </span>
        <div role="group" aria-labelledby={labelId} className="flex gap-1.5">
          {DATE_PRESETS.map(({ days, label }) => {
            const range = presetRange(days, today)
            const active = from === range.from && to === range.to
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(days)}
                className={cx(
                  'h-9 cursor-pointer rounded-lg border px-3 text-small font-semibold whitespace-nowrap shadow-md transition-colors',
                  active
                    ? 'border-tone bg-tone text-white'
                    : 'border-line-subtle bg-surface text-ink-secondary hover:border-tone/30 hover:text-tone',
                  focusRing
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          {['from', 'to'].map((key) => (
            <div key={key} className="contents">
              {key === 'to' && (
                <span aria-hidden="true" className="text-ink-subtle max-sm:hidden">
                  –
                </span>
              )}
              <label className="relative block w-[204px] shrink-0 max-sm:w-full">
                <span
                  ref={(element) => {
                    inlineLabelRefs.current[key] = element
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 z-1 -translate-y-1/2 whitespace-nowrap text-small text-ink-muted"
                >
                  {LABELS[key]}:
                </span>
                {renderInput(key, {
                  ariaLabel: LABELS[key],
                  style: {
                    paddingLeft: `calc(0.75rem + ${inlineLabelWidths[key] || 66}px + 0.5rem)`,
                  },
                  className:
                    'h-9 w-full min-w-0 rounded-lg border border-line-subtle bg-surface pr-9 pl-[4.75rem] text-small font-semibold text-ink shadow-md outline-none placeholder:font-normal placeholder:text-ink-subtle focus:ring-2 focus:ring-focus/20 aria-invalid:ring-2 aria-invalid:ring-danger/30',
                })}
              </label>
            </div>
          ))}
        </div>
        {children}
        {invalid && (
          <p id={errorId} role="alert" className="basis-full text-small text-danger-ink">
            {errorMessage}
          </p>
        )}
      </div>
    )
  }

  const inputClassName = cx(
    'h-9 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 pr-10 text-small font-normal text-ink',
    'placeholder:text-ink-subtle aria-invalid:border-danger',
    focusRing
  )

  return (
    <div className="mt-3 border-t border-line-subtle pt-3">
      <div className="flex flex-wrap items-end gap-2.5">
        {['from', 'to'].map((key) => (
          <div key={key} className="contents">
            {key === 'to' && (
              <span aria-hidden="true" className="leading-9 text-ink-subtle max-sm:hidden">
                —
              </span>
            )}
            <label className="flex w-44 flex-col gap-1.5 text-small font-semibold text-ink-secondary max-sm:flex-1">
              {LABELS[key]}
              {renderInput(key, { className: inputClassName })}
            </label>
          </div>
        ))}
        {children}
      </div>
      {invalid && (
        <p id={errorId} role="alert" className="mt-3 text-small text-danger-ink">
          {errorMessage}
        </p>
      )}
    </div>
  )
}

export default function DateRange({ from, to, onChange, children, inline = false }) {
  const baseId = useId()
  return (
    <DateFields
      key={`${from}|${to}`}
      baseId={baseId}
      from={from}
      to={to}
      onChange={onChange}
      inline={inline}
    >
      {children}
    </DateFields>
  )
}
