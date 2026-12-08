import { useRef } from 'react'
import Icon from '../../common/Icon'
import { cx, focusRing } from '../../backoffice/classes'

// Mỗi tab một sắc navy, đậm nhất ở tab đầu rồi nhạt dần theo thứ tự tab
const CATEGORY_TABS = [
  { key: 'general', label: 'Thông tin chung', icon: 'info', shade: '#13285a' },
  { key: 'attributes', label: 'Thuộc tính', icon: 'list', shade: '#22437c' },
  { key: 'relations', label: 'Quan hệ', icon: 'link', shade: '#335e9f' },
  { key: 'algorithm', label: 'Cấu hình thuật toán', icon: 'activity', shade: '#4d7abb' },
  { key: 'questions', label: 'Câu hỏi xác minh', icon: 'chat', shade: '#6f95cf' },
]

export default function CategoryTabs({ value, dirty = false, onChange }) {
  const refs = useRef([])
  const move = (event, index) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (index + step + CATEGORY_TABS.length) % CATEGORY_TABS.length
    if (onChange(CATEGORY_TABS[next].key) !== false) refs.current[next]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="Nhóm cấu hình danh mục"
      className="relative -mb-px flex gap-1 overflow-x-auto"
    >
      {/* Mô tả cho trình đọc màn hình, gắn vào tab đang có thay đổi chưa lưu */}
      <span id="category-tab-unsaved" hidden>
        Có thay đổi chưa lưu
      </span>
      {CATEGORY_TABS.map((tab, index) => {
        const active = tab.key === value
        const unsaved = active && dirty
        return (
          <button
            key={tab.key}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="tab"
            id={`category-tab-${tab.key}`}
            aria-selected={active}
            aria-controls={`category-panel-${tab.key}`}
            aria-describedby={unsaved ? 'category-tab-unsaved' : undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => move(event, index)}
            style={{ '--tab': tab.shade }}
            className={cx(
              'relative flex min-w-0 shrink-0 cursor-pointer items-center gap-2.5 rounded-t-lg px-4 py-2.5 text-left text-small font-semibold transition-colors after:absolute after:inset-x-1 after:bottom-0 after:rounded-full after:transition-all',
              active
                ? 'text-tone after:h-0.75 after:bg-(--tab)'
                : 'text-ink-muted after:h-0.5 after:bg-(--tab)/35 hover:bg-tone/4 hover:text-tone hover:after:bg-(--tab)/60',
              focusRing
            )}
          >
            <span
              className={cx(
                'grid size-7 shrink-0 place-items-center rounded-full border transition-colors',
                active
                  ? 'border-(--tab) bg-(--tab) text-white'
                  : 'border-(--tab)/25 bg-(--tab)/6 text-(--tab)/60'
              )}
            >
              <Icon name={tab.icon} size={14} />
            </span>
            <span className="min-w-0 leading-snug">{tab.label}</span>
            {unsaved && (
              <span
                aria-hidden="true"
                className="-ml-1 size-1.5 shrink-0 rounded-full bg-warning"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
