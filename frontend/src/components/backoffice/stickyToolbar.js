import useRevealOnScrollUp from '../../hooks/useRevealOnScrollUp'
import { cx } from './classes'

// Thanh bộ lọc + phân trang dính dưới tiêu đề trang (màn lớn): cuộn xuống thì khuất, cuộn lên thì hiện.
// Đầu bảng đọc --sticky-offset để dính ngay dưới thanh
export default function useStickyToolbar() {
  const { ref, hidden, height, reveal } = useRevealOnScrollUp()

  return {
    rootClassName: 'lg:[--sticky-offset:var(--toolbar-sticky-offset)]',
    rootStyle: {
      '--toolbar-sticky-offset': hidden ? '3rem' : `calc(3rem + ${height}px)`,
    },
    toolbarRef: ref,
    toolbarClassName: cx(
      'bg-canvas pt-3 pb-2.5 transition-transform duration-200 motion-reduce:transition-none lg:sticky lg:top-12 lg:z-15',
      hidden && 'lg:-translate-y-full'
    ),
    toolbarHidden: hidden,
    revealToolbar: reveal,
  }
}

// Về đầu trang để thấy bộ lọc và đầu bảng, dùng khi đổi trang hoặc đổi bộ lọc.
// Đang ở đầu trang thì thôi
export function scrollPageToTop() {
  if (window.scrollY < 1) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
}

const formatDay = (value) => value.split('-').reverse().join('/')

// Nhãn các bộ lọc khác mặc định (cho "Đang lọc" và số trên nút đặt lại). describe[key] trả rỗng thì bỏ qua.
// Từ ngày và Đến ngày gộp thành một nhãn, tính là một bộ lọc
export function activeFilterLabels(filters, defaults, describe = {}) {
  const fallback = { query: (value) => `“${value.trim()}”` }
  const changed = (key) => {
    const value = filters[key] ?? ''
    return (
      value !== defaults[key] && !(typeof value === 'string' && !value.trim() && !defaults[key])
    )
  }
  let dateShown = false
  return Object.keys(defaults)
    .filter(changed)
    .map((key) => {
      if (key !== 'from' && key !== 'to') {
        return (describe[key] || fallback[key] || String)(filters[key] ?? '')
      }
      if (dateShown) return ''
      dateShown = true
      return dateRangeLabel(changed('from') && filters.from, changed('to') && filters.to)
    })
    .filter(Boolean)
}

// Nhãn khoảng thời gian: đủ hai đầu thì "03/12/2026 – 09/12/2026", thiếu một đầu thì "Từ …" / "Đến …"
export function dateRangeLabel(from, to) {
  if (from && to) return from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`
  if (from) return `Từ ${formatDay(from)}`
  if (to) return `Đến ${formatDay(to)}`
  return ''
}
