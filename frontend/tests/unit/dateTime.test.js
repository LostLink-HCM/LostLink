import { describe, expect, it } from 'vitest'
import { formatDateTime } from '../../src/lib/dateTime.js'

describe('formatDateTime', () => {
  it('hiển thị giờ trước ngày theo giờ Việt Nam, kể cả khi sang ngày mới', () => {
    expect(formatDateTime('2026-12-12T13:05:00Z')).toBe('20:05 12/12/2026')
    expect(formatDateTime('2026-11-10T17:30:00Z')).toBe('00:30 11/11/2026')
  })

  it('nửa đêm là 00:00, không phải 24:00', () => {
    expect(formatDateTime('2026-12-11T17:00:00Z')).toBe('00:00 12/12/2026')
  })

  it('nhận cả Date và số mili giây', () => {
    const value = Date.parse('2026-01-05T02:09:00Z')
    expect(formatDateTime(new Date(value))).toBe('09:09 05/01/2026')
    expect(formatDateTime(value)).toBe('09:09 05/01/2026')
  })

  it('trả chuỗi rỗng khi thiếu hoặc không hợp lệ', () => {
    expect(formatDateTime(null)).toBe('')
    expect(formatDateTime(undefined)).toBe('')
    expect(formatDateTime('')).toBe('')
    expect(formatDateTime('invalid-date')).toBe('')
  })
})
