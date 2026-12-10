import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { readStoredFilters, writeStoredFilters } from '../lib/backoffice/storedFilters'

// useState cho bộ lọc của trang quản trị, nhớ lại khi quay về trang (xem lib/backoffice/storedFilters).
// restore = false: mở trang từ liên kết tới một đối tượng cụ thể thì bắt đầu từ bộ lọc mặc định để
// đối tượng đó không bị bộ lọc cũ che mất. Bộ lọc đã nhớ chỉ bị ghi đè khi người dùng lọc lại.
// overrides: giá trị lấy từ liên kết, đè lên bộ lọc lúc mở trang.
// enabled = false: như useState thường, không đọc không ghi
export default function useStoredFilters(
  defaults,
  { restore = true, enabled = true, overrides } = {}
) {
  // Bỏ dấu / cuối để /moderator/posts và /moderator/posts/ chung một bộ lọc
  const pathname = useLocation().pathname.replace(/\/+$/, '') || '/'
  const defaultsRef = useRef(defaults)
  const [filters, setFilters] = useState(() => ({
    ...(enabled && restore ? readStoredFilters(pathname, defaults) : defaults),
    ...overrides,
  }))
  const initialRef = useRef(filters)

  useEffect(() => {
    if (!enabled || filters === initialRef.current) return
    writeStoredFilters(pathname, filters, defaultsRef.current)
  }, [enabled, pathname, filters])

  return [filters, setFilters]
}
