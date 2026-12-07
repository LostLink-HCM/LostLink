import useRevealOnScrollUp from '../../hooks/useRevealOnScrollUp'
import { cx } from './classes'

// Thanh công cụ của trang có bảng (bộ lọc + tổng số + phân trang): màn hình lớn thì dính dưới
// thanh tiêu đề trang (48px), cuộn xuống thì khuất, cuộn lên thì hiện lại. Tiêu đề bảng
// (DataTable) đọc --sticky-offset nên luôn dính ngay dưới thanh khi thanh đang hiện.
// rootClassName/rootStyle gắn vào khung trang, toolbarRef/toolbarClassName gắn vào thanh.
// hidden/reveal dùng cho nhãn "Đang lọc" trên thanh tiêu đề (ActiveFiltersBadge)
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

// Danh sách nhãn của các bộ lọc đang khác mặc định, cho nhãn "Đang lọc".
// describe[key](value) trả về nhãn hiển thị, trả về rỗng thì bỏ qua bộ lọc đó.
// Mặc định: ô tìm kiếm hiện trong ngoặc kép, ngày hiện "Từ"/"Đến", còn lại hiện nguyên giá trị
export function activeFilterLabels(filters, defaults, describe = {}) {
  const fallback = {
    query: (value) => `“${value.trim()}”`,
    from: (value) => `Từ ${formatDay(value)}`,
    to: (value) => `Đến ${formatDay(value)}`,
  }
  return Object.keys(defaults)
    .filter((key) => {
      const value = filters[key] ?? ''
      return (
        value !== defaults[key] && !(typeof value === 'string' && !value.trim() && !defaults[key])
      )
    })
    .map((key) => (describe[key] || fallback[key] || String)(filters[key] ?? ''))
    .filter(Boolean)
}
