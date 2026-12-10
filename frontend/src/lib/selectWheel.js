// Opera: lăn chuột trong danh sách .ui-select cuộn cả trang và không chặn được (cancelable = false).
// Gặp sự kiện như vậy thì khóa cuộn trang (xem tailwind.css) và tự cuộn danh sách. Chỉ nghe khi đang ở ô chọn
const FALLBACK_CLASS = 'select-wheel-fallback'

const selectOf = (target) => (target instanceof Element ? target.closest('select.ui-select') : null)

// Các lựa chọn đang thấy trong danh sách (phần bị khung che thì không tính)
const visibleOptions = (select) =>
  [...select.options].filter((option) => {
    const box = option.getBoundingClientRect()
    if (!box.height) return false
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return hit === option || option.contains(hit)
  })

export function installSelectWheelFallback() {
  if (typeof CSS === 'undefined' || !CSS.supports('selector(:open)')) return

  let pending = 0
  // Vị trí trang lúc vào ô chọn: nấc lăn đầu tiên (lúc chưa biết phải xử lý) đã kịp cuộn trang
  // thì đưa trang về lại chỗ này
  let pageTop = 0

  const onWheel = (event) => {
    if (event.cancelable || !event.deltaY) return
    const select = selectOf(event.target)
    if (!select?.matches(':open')) return
    document.documentElement.classList.add(FALLBACK_CLASS)

    const visible = visibleOptions(select)
    if (!visible.length) return
    const rowHeight = visible[0].getBoundingClientRect().height
    pending +=
      event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * rowHeight
    const steps = Math.trunc(pending / rowHeight)
    if (!steps) return
    pending -= steps * rowHeight

    const options = [...select.options]
    const edge = steps > 0 ? visible.at(-1) : visible[0]
    const index = Math.min(options.length - 1, Math.max(0, options.indexOf(edge) + steps))
    options[index].scrollIntoView({ block: 'nearest', container: 'nearest' })
  }

  const onScroll = () => {
    const locked =
      document.documentElement.classList.contains(FALLBACK_CLASS) &&
      document.querySelector('select.ui-select:open')
    if (locked && window.scrollY !== pageTop) window.scrollTo({ top: pageTop, behavior: 'instant' })
  }

  document.addEventListener('focusin', (event) => {
    if (!selectOf(event.target) || selectOf(event.relatedTarget)) return
    pending = 0
    pageTop = window.scrollY
    document.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  document.addEventListener('focusout', (event) => {
    const select = selectOf(event.target)
    if (select && !select.contains(event.relatedTarget)) {
      document.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
    }
  })
}
