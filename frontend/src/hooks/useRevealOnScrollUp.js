import { useCallback, useEffect, useRef, useState } from 'react'

// Thanh công cụ dính kiểu "cuộn xuống thì khuất, cuộn lên thì hiện lại".
// Cuộn xuống một đoạn ngắn là khuất, nhưng phải cuộn lên liên tục một đoạn dài (hoặc vuốt nhanh)
// mới hiện, để lỡ tay cuộn lên xem lại dòng trước không làm thanh chớp ra che bảng.
// Đang gõ trong ô nhập của thanh thì thanh luôn hiện.
// Trả về ref gắn vào thanh, trạng thái khuất, chiều cao thanh và hàm hiện lại thanh
export default function useRevealOnScrollUp({
  hideAfter = 12,
  revealAfter = 72,
  flickDistance = 40,
} = {}) {
  const ref = useRef(null)
  const [hidden, setHidden] = useState(false)
  const [height, setHeight] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined

    const observer = new ResizeObserver(() => setHeight(element.offsetHeight))
    observer.observe(element)

    let lastY = window.scrollY
    let downDistance = 0
    let upDistance = 0

    const typingInside = () => {
      const active = document.activeElement
      return element.contains(active) && active.matches('input, textarea')
    }

    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastY
      lastY = y

      // Chưa cuộn qua hết chiều cao thanh hoặc đang gõ trong thanh thì luôn để hiện
      if (y <= element.offsetHeight || typingInside()) {
        downDistance = 0
        upDistance = 0
        setHidden(false)
        return
      }

      if (delta > 0) {
        downDistance += delta
        upDistance = 0
        if (downDistance >= hideAfter) setHidden(true)
      } else if (delta < 0) {
        upDistance -= delta
        downDistance = 0
        if (upDistance >= revealAfter || -delta >= flickDistance) setHidden(false)
      }
    }
    // Dùng bàn phím đi vào thanh đang khuất thì hiện lại
    const onFocusIn = () => setHidden(false)

    window.addEventListener('scroll', onScroll, { passive: true })
    element.addEventListener('focusin', onFocusIn)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      element.removeEventListener('focusin', onFocusIn)
    }
  }, [hideAfter, revealAfter, flickDistance])

  const reveal = useCallback(() => setHidden(false), [])

  return { ref, hidden, height, reveal }
}
