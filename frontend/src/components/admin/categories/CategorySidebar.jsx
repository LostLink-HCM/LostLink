import { useId, useMemo, useRef, useState } from 'react'
import Icon from '../../common/Icon'
import { cx, focusRing } from '../../backoffice/classes'
import CategoryAvatar from './CategoryAvatar'

// Cột danh sách danh mục bên trái trang quản lý
// Màn hình hẹp trang dùng dropdown CategoryList thay cho cột này
export default function CategorySidebar({
  categories,
  total,
  loading = false,
  selectedId,
  onSelect,
  onAdd,
}) {
  const [query, setQuery] = useState('')
  const listRef = useRef(null)
  const inputId = useId()
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi')
    return categories.filter((category) =>
      `${category.name} ${category.aliases.join(' ')}`
        .toLocaleLowerCase('vi')
        .includes(normalizedQuery)
    )
  }, [categories, query])
  // Chỉ một dòng nhận Tab: dòng đang chọn, hoặc dòng đầu nếu dòng đang chọn bị lọc mất
  const tabStopId = filtered.some((category) => category.id === selectedId)
    ? selectedId
    : filtered[0]?.id

  const options = () => [...(listRef.current?.querySelectorAll('[role="option"]') ?? [])]
  const focusOption = (index) => {
    const items = options()
    if (items.length) items[(index + items.length) % items.length].focus()
  }

  const moveInList = (event) => {
    const items = options()
    const index = items.indexOf(document.activeElement)
    const target = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: items.length - 1,
    }[event.key]
    if (target == null) return
    event.preventDefault()
    focusOption(target)
  }

  return (
    <aside
      aria-label="Danh sách danh mục"
      className="sticky top-[calc(var(--sticky-offset,0px)+1.25rem)] flex max-h-[calc(100dvh-var(--sticky-offset,0px)-2.5rem)] min-w-0 flex-col rounded-2xl border border-transparent bg-white shadow-[0_4px_14px_#16233a0d]"
    >
      <div className="border-b border-line p-3">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="shrink-0 text-small font-semibold whitespace-nowrap text-ink-secondary"
          >
            Danh mục: {total}
          </label>
          <button
            type="button"
            className={cx(
              'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-tone pr-3 pl-2.5 text-caption font-semibold whitespace-nowrap text-white transition-colors hover:bg-tone-hover',
              focusRing
            )}
            onClick={onAdd}
          >
            <Icon name="plus" size={15} />
            Thêm danh mục
          </button>
        </div>
        <div className="flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface px-2.5 transition focus-within:border-focus focus-within:ring-2 focus-within:ring-focus/20">
          <Icon name="search" size={16} className="shrink-0 text-ink-muted" />
          <input
            id={inputId}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-small font-medium text-ink outline-none placeholder:font-normal placeholder:text-ink-subtle"
            value={query}
            placeholder="Tìm danh mục"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                focusOption(0)
              }
            }}
          />
        </div>
      </div>

      <div
        ref={listRef}
        role="listbox"
        aria-label="Danh mục"
        className="min-h-0 flex-1 overflow-y-auto p-1.5"
        onKeyDown={moveInList}
      >
        {filtered.map((category) => {
          const isSelected = category.id === selectedId
          return (
            <button
              key={category.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={category.id === tabStopId ? 0 : -1}
              className={cx(
                'relative flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small transition-colors',
                isSelected
                  ? 'bg-tone/8 font-bold text-tone before:absolute before:inset-y-2 before:left-0 before:w-0.75 before:rounded-full before:bg-tone'
                  : 'font-medium text-ink-secondary hover:bg-tone/4 hover:text-tone',
                focusRing
              )}
              onClick={() => onSelect(category.id)}
            >
              <CategoryAvatar src={category.icon} className="size-7 rounded-md [&_svg]:size-4" />
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
            </button>
          )
        })}
        {!filtered.length && (
          <p className="m-0 px-3 py-6 text-center text-small text-ink-muted">
            {loading ? 'Đang tải danh mục…' : 'Không tìm thấy danh mục'}
          </p>
        )}
      </div>
    </aside>
  )
}
