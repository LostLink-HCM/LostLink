import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Icon from '../../common/Icon'
import { cx, focusRing } from '../../backoffice/classes'
import CategoryAvatar from './CategoryAvatar'

export default function CategoryList({ categories, total, loading = false, selectedId, onSelect }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const listboxId = useId()
  const selected = categories.find((category) => category.id === selectedId)
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi')
    return categories.filter((category) =>
      `${category.name} ${category.aliases.join(' ')}`
        .toLocaleLowerCase('vi')
        .includes(normalizedQuery)
    )
  }, [categories, query])

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  const openMenu = () => {
    setQuery('')
    setActiveIndex(
      Math.max(
        0,
        categories.findIndex((category) => category.id === selectedId)
      )
    )
    setOpen(true)
  }

  const chooseCategory = (category) => {
    onSelect(category.id)
    setOpen(false)
    setQuery('')
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      setQuery('')
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openMenu()
      if (!filtered.length) return
      setActiveIndex((current) =>
        event.key === 'ArrowDown'
          ? (current + 1) % filtered.length
          : (current - 1 + filtered.length) % filtered.length
      )
      return
    }
    if (event.key === 'Enter' && open && filtered.length) {
      event.preventDefault()
      chooseCategory(filtered[Math.min(activeIndex, filtered.length - 1)])
    }
  }

  return (
    <div className="w-full max-w-[320px]">
      <div>
        <div className="mb-2 flex items-baseline gap-3">
          <label
            htmlFor={`${listboxId}-input`}
            className="text-small font-semibold text-ink-secondary"
          >
            Danh mục: {total}
          </label>
        </div>
        <div ref={rootRef} className="relative z-30">
          {/* Cùng kiểu ô chọn lọc ở trang Người dùng; đóng thì hiện ảnh danh mục, mở thì thành ô tìm */}
          <div className="flex h-10 items-center gap-2.5 rounded-lg border border-line-strong bg-surface pr-1 pl-2.5 transition focus-within:border-focus focus-within:ring-2 focus-within:ring-focus/20">
            {open || !selected ? (
              <Icon name="search" size={17} className="mx-0.5 shrink-0 text-ink-muted" />
            ) : (
              <CategoryAvatar src={selected.icon} className="size-6 rounded-md [&_svg]:size-3.5" />
            )}
            <input
              ref={inputRef}
              id={`${listboxId}-input`}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-activedescendant={
                open && filtered.length ? `${listboxId}-option-${activeIndex}` : undefined
              }
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 text-small font-semibold text-ink outline-none placeholder:font-normal placeholder:text-ink-subtle"
              value={open ? query : (selected?.name ?? '')}
              placeholder="Tìm hoặc chọn danh mục"
              onFocus={() => {
                if (!open) openMenu()
              }}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
                setOpen(true)
              }}
              onKeyDown={handleKeyDown}
            />
            <button
              type="button"
              aria-label={open ? 'Đóng danh sách danh mục' : 'Mở danh sách danh mục'}
              aria-expanded={open}
              onClick={() => {
                if (open) {
                  setOpen(false)
                  setQuery('')
                } else {
                  openMenu()
                  inputRef.current?.focus()
                }
              }}
              className={cx(
                'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-ink-muted transition hover:text-tone',
                focusRing
              )}
            >
              <Icon
                name="next"
                size={16}
                className={cx('transition-transform', open ? '-rotate-90' : 'rotate-90')}
              />
            </button>
          </div>

          {open && (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Danh sách danh mục"
              className="absolute top-[calc(100%+6px)] right-0 left-0 z-50 max-h-72 overflow-auto overscroll-contain rounded-xl border border-line-strong bg-surface p-1.25 shadow-[0_14px_32px_-12px_rgb(11_25_48/0.35),0_2px_6px_-2px_rgb(11_25_48/0.12)]"
            >
              {filtered.map((category, index) => {
                const active = index === activeIndex
                const isSelected = category.id === selectedId
                return (
                  <button
                    key={category.id}
                    id={`${listboxId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={cx(
                      'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.75 text-left text-small font-medium text-ink-secondary',
                      active && 'bg-tone/8 text-tone',
                      isSelected && 'font-bold text-tone',
                      focusRing
                    )}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => chooseCategory(category)}
                  >
                    <CategoryAvatar
                      src={category.icon}
                      className="size-6 rounded-md [&_svg]:size-3.5"
                    />
                    <span className="min-w-0 flex-1 truncate">{category.name}</span>
                    {/* Dấu ✓ bằng ký tự như dấu của ô chọn gốc ở các trang khác */}
                    {isSelected && (
                      <span aria-hidden="true" className="shrink-0 text-tone">
                        ✓
                      </span>
                    )}
                  </button>
                )
              })}
              {!filtered.length && (
                <p className="m-0 px-3 py-5 text-center text-small text-ink-muted">
                  {loading ? 'Đang tải danh mục…' : 'Không tìm thấy danh mục'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
