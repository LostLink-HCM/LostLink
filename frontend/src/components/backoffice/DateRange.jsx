import { useId, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../common/Icon'
import { cx, focusRing } from './classes'

const toDisplayDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ''
}

const toIsoDate = (value) => {
  const input = value.trim()
  const displayMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input)
  const match = displayMatch ? [null, displayMatch[3], displayMatch[2], displayMatch[1]] : isoMatch

  if (!match) return ''

  const [, year, month, day] = match
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  if (
    Number(year) < 1000 ||
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() !== Number(month) - 1 ||
    parsed.getUTCDate() !== Number(day)
  ) {
    return ''
  }

  return `${year}-${month}-${day}`
}

function DateFields({ from, to, onChange, children, inline }) {
  const errorId = useId()
  const calendarInputs = useRef({})
  const inlineLabelRefs = useRef({})
  const [inlineLabelWidths, setInlineLabelWidths] = useState({ from: 0, to: 0 })
  const [drafts, setDrafts] = useState({ from: toDisplayDate(from), to: toDisplayDate(to) })
  const [formatErrors, setFormatErrors] = useState({ from: false, to: false })
  const invalidRange = Boolean(from && to && from > to)
  const inputClassName = cx(
    'h-9 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 pr-10 text-small font-normal text-ink',
    'placeholder:text-ink-subtle aria-invalid:border-danger',
    focusRing
  )

  const updateDraft = (key, value) => {
    setDrafts((previous) => ({ ...previous, [key]: value }))
    const parsed = value ? toIsoDate(value) : ''
    if (value && parsed) {
      setDrafts((previous) => ({ ...previous, [key]: toDisplayDate(parsed) }))
      setFormatErrors((previous) => ({ ...previous, [key]: false }))
      onChange(key, parsed)
    } else if (!value) {
      setFormatErrors((previous) => ({ ...previous, [key]: false }))
      onChange(key, '')
    }
  }

  const updateFromCalendar = (key, value) => {
    setDrafts((previous) => ({ ...previous, [key]: toDisplayDate(value) }))
    setFormatErrors((previous) => ({ ...previous, [key]: false }))
    onChange(key, value)
  }

  const openCalendar = (key) => {
    const input = calendarInputs.current[key]
    if (!input) return

    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker()
        return
      }
    } catch {
      // Fall back to click for browsers that don't support showPicker on this input.
    }

    input.click()
  }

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

  const hasFormatError = formatErrors.from || formatErrors.to
  const invalid = invalidRange || hasFormatError
  const errorMessage = hasFormatError
    ? 'Ngày không hợp lệ, định dạng đúng là DD/MM/YYYY.'
    : 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.'

  if (inline) {
    return (
      <div className="flex w-full flex-wrap items-center gap-3">
        {['from', 'to'].map((key) => (
          <label key={key} className="relative block w-[204px] shrink-0 max-sm:w-full">
            <span
              ref={(element) => {
                inlineLabelRefs.current[key] = element
              }}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 whitespace-nowrap text-small text-ink-muted"
            >
              {key === 'from' ? 'Từ ngày:' : 'Đến ngày:'}
            </span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder="dd/mm/yyyy"
              value={drafts[key]}
              onChange={(event) => updateDraft(key, event.target.value)}
              onBlur={() =>
                setFormatErrors((previous) => ({
                  ...previous,
                  [key]: Boolean(drafts[key] && !toIsoDate(drafts[key])),
                }))
              }
              aria-label={key === 'from' ? 'Từ ngày' : 'Đến ngày'}
              aria-invalid={formatErrors[key] || invalidRange || undefined}
              aria-describedby={invalid ? errorId : undefined}
              style={{ paddingLeft: `calc(0.75rem + ${inlineLabelWidths[key] || 66}px + 0.5rem)` }}
              className="h-9 w-full min-w-0 rounded-lg border border-line-subtle bg-surface pr-9 pl-[4.75rem] text-small font-semibold text-ink shadow-md outline-none placeholder:font-normal placeholder:text-ink-subtle focus:ring-2 focus:ring-focus/20 aria-invalid:ring-2 aria-invalid:ring-danger/30"
            />
            <input
              ref={(element) => {
                calendarInputs.current[key] = element
              }}
              type="date"
              lang="vi"
              aria-hidden="true"
              tabIndex={-1}
              value={key === 'from' ? from : to}
              max={key === 'from' ? to || undefined : undefined}
              min={key === 'to' ? from || undefined : undefined}
              onChange={(event) => updateFromCalendar(key, event.target.value)}
              className="pointer-events-none absolute top-0 right-0 h-9 w-9 opacity-0"
            />
            <button
              type="button"
              aria-label={key === 'from' ? 'Chọn từ ngày trên lịch' : 'Chọn đến ngày trên lịch'}
              className={cx(
                'absolute top-0 right-0 grid h-9 w-9 cursor-pointer place-items-center rounded-r-lg text-ink-muted transition-colors hover:text-primary',
                focusRing
              )}
              onClick={() => openCalendar(key)}
            >
              <Icon name="calendar" size={16} />
            </button>
          </label>
        ))}
        {children}
        {invalid && (
          <p id={errorId} role="alert" className="basis-full text-small text-danger-ink">
            {errorMessage}
          </p>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="mt-3 border-t border-line-subtle pt-3">
        <div className="flex flex-wrap items-end gap-2.5">
          <label className="flex w-44 flex-col gap-1.5 text-small font-semibold text-ink-secondary max-sm:flex-1">
            Từ ngày
            <span className="relative block">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                placeholder="dd/mm/yyyy"
                value={drafts.from}
                onChange={(event) => updateDraft('from', event.target.value)}
                onBlur={() =>
                  setFormatErrors((previous) => ({
                    ...previous,
                    from: Boolean(drafts.from && !toIsoDate(drafts.from)),
                  }))
                }
                aria-invalid={formatErrors.from || invalidRange || undefined}
                aria-describedby={invalid ? errorId : undefined}
                className={inputClassName}
              />
              <input
                ref={(element) => {
                  calendarInputs.current.from = element
                }}
                type="date"
                lang="vi"
                aria-hidden="true"
                tabIndex={-1}
                value={from}
                max={to || undefined}
                onChange={(event) => updateFromCalendar('from', event.target.value)}
                className="pointer-events-none absolute top-0 right-0 h-9 w-9 opacity-0"
              />
              <button
                type="button"
                aria-label="Chọn từ ngày trên lịch"
                className={cx(
                  'absolute top-0 right-0 grid h-9 w-9 cursor-pointer place-items-center rounded-r-lg text-ink-muted transition-colors hover:text-primary',
                  focusRing
                )}
                onClick={() => openCalendar('from')}
              >
                <Icon name="calendar" size={16} />
              </button>
            </span>
          </label>
          <span aria-hidden="true" className="leading-9 text-ink-subtle max-sm:hidden">
            —
          </span>
          <label className="flex w-44 flex-col gap-1.5 text-small font-semibold text-ink-secondary max-sm:flex-1">
            Đến ngày
            <span className="relative block">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                placeholder="dd/mm/yyyy"
                value={drafts.to}
                onChange={(event) => updateDraft('to', event.target.value)}
                onBlur={() =>
                  setFormatErrors((previous) => ({
                    ...previous,
                    to: Boolean(drafts.to && !toIsoDate(drafts.to)),
                  }))
                }
                aria-invalid={formatErrors.to || invalidRange || undefined}
                aria-describedby={invalid ? errorId : undefined}
                className={inputClassName}
              />
              <input
                ref={(element) => {
                  calendarInputs.current.to = element
                }}
                type="date"
                lang="vi"
                aria-hidden="true"
                tabIndex={-1}
                value={to}
                min={from || undefined}
                onChange={(event) => updateFromCalendar('to', event.target.value)}
                className="pointer-events-none absolute top-0 right-0 h-9 w-9 opacity-0"
              />
              <button
                type="button"
                aria-label="Chọn đến ngày trên lịch"
                className={cx(
                  'absolute top-0 right-0 grid h-9 w-9 cursor-pointer place-items-center rounded-r-lg text-ink-muted transition-colors hover:text-primary',
                  focusRing
                )}
                onClick={() => openCalendar('to')}
              >
                <Icon name="calendar" size={16} />
              </button>
            </span>
          </label>
          {children}
        </div>
        {invalid && (
          <p id={errorId} role="alert" className="mt-3 text-small text-danger-ink">
            {errorMessage}
          </p>
        )}
      </div>
    </>
  )
}

export default function DateRange({ from, to, onChange, children, inline = false }) {
  return (
    <DateFields key={`${from}|${to}`} from={from} to={to} onChange={onChange} inline={inline}>
      {children}
    </DateFields>
  )
}
