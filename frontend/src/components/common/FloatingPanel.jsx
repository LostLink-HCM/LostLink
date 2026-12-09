import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'

const GAP = 6
const EDGE = 8
const MIN_WIDTH = 256

// Khung nổi bám theo phần tử anchor, render ra body để không bị khung cuộn cắt hay đẩy dài.
// Thiếu chỗ phía dưới thì lật lên trên anchor
export default function FloatingPanel({ anchorRef, panelRef, children }) {
  const [style, setStyle] = useState({ visibility: 'hidden' })

  useLayoutEffect(() => {
    const update = () => {
      const anchor = anchorRef.current
      const panel = panelRef.current
      if (!anchor || !panel) return
      const box = anchor.getBoundingClientRect()
      const width = Math.max(box.width, MIN_WIDTH)
      const height = panel.offsetHeight
      const left = Math.min(Math.max(box.left, EDGE), window.innerWidth - width - EDGE)
      const below = box.bottom + GAP
      const fitsBelow = below + height <= window.innerHeight - EDGE
      const top = fitsBelow || box.top - GAP - height < EDGE ? below : box.top - GAP - height
      setStyle({ top, left, width })
    }
    update()
    // capture: bắt cả cuộn trong khung bộ lọc, không chỉ cuộn trang
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const observer = new ResizeObserver(update)
    if (panelRef.current) observer.observe(panelRef.current)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      observer.disconnect()
    }
  }, [anchorRef, panelRef])

  return createPortal(
    <div ref={panelRef} className="fixed z-60" style={style}>
      {children}
    </div>,
    document.body
  )
}
