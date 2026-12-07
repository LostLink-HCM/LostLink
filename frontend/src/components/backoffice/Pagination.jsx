import Icon from '../common/Icon'
import IconButton from './IconButton'
import { scrollPageToTop } from './stickyToolbar'
import { cx, focusRing } from './classes'

export default function Pagination({
  page,
  total,
  pageSize,
  onChange,
  noun = 'mục',
  showSummary = true,
  // compact: nút nhỏ hơn, trang trước/sau chỉ còn mũi tên
  compact = false,
  label = 'Phân trang',
  // Bộ phân trang dưới bảng: đổi trang thì cuộn lên đầu để thấy dòng đầu tiên
  scrollToTop = false,
}) {
  const go = (target) => {
    onChange(target)
    if (scrollToTop) scrollPageToTop()
  }
  const arrow = (icon, text, disabled, target) =>
    compact ? (
      <button
        type="button"
        aria-label={text}
        title={text}
        disabled={disabled}
        onClick={() => go(target)}
        className={cx(
          'inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:text-tone disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-ink-muted',
          focusRing
        )}
      >
        <Icon name={icon} size={16} />
      </button>
    ) : (
      <IconButton
        icon={icon}
        label={text}
        bordered
        disabled={disabled}
        onClick={() => go(target)}
      />
    )

  const pages = Math.max(1, Math.ceil(total / pageSize))
  const first = total ? (page - 1) * pageSize + 1 : 0
  const pageNumbers = new Set([1, pages])

  for (let number = Math.max(1, page - 1); number <= Math.min(pages, page + 1); number += 1) {
    pageNumbers.add(number)
  }

  const visiblePages = [...pageNumbers].sort((a, b) => a - b)
  const pageItems = []
  visiblePages.forEach((number, index) => {
    if (index > 0) {
      const previous = visiblePages[index - 1]
      if (number - previous === 2) pageItems.push(previous + 1)
      else if (number - previous > 2) pageItems.push(`ellipsis-${previous}-${number}`)
    }
    pageItems.push(number)
  })

  return (
    <nav
      aria-label={label}
      className={cx(
        'flex flex-wrap items-center gap-4 text-small text-ink-subtle',
        showSummary ? 'justify-between' : 'justify-end'
      )}
    >
      {showSummary && (
        <span>
          Hiển thị {first}–{Math.min(page * pageSize, total)} trong số {total} {noun}
        </span>
      )}
      <div className={cx('flex items-center', compact ? 'gap-1' : 'gap-1.5')}>
        {arrow('back', 'Trang trước', page === 1, page - 1)}
        {pageItems.map((item) =>
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              aria-label={`Trang ${item}`}
              aria-current={page === item ? 'page' : undefined}
              onClick={() => go(item)}
              className={cx(
                'cursor-pointer rounded-md border font-semibold',
                compact ? 'size-7 text-caption' : 'size-8 text-small',
                page === item
                  ? 'border-tone bg-tone text-white'
                  : 'border-line bg-surface text-ink-muted hover:border-tone/30 hover:bg-tone/6 hover:text-tone',
                focusRing
              )}
            >
              {item}
            </button>
          ) : (
            <span
              key={item}
              aria-hidden="true"
              className={cx(
                'inline-flex items-center justify-center text-ink-muted',
                compact ? 'size-7 text-caption' : 'size-8 text-small'
              )}
            >
              …
            </span>
          )
        )}
        {arrow('next', 'Trang sau', page === pages, page + 1)}
      </div>
    </nav>
  )
}
