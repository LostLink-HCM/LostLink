import { describe, expect, it } from 'vitest'

import { presetRange, toDisplayDate, toIsoDate } from '../../src/lib/backoffice/dateInput.js'

describe('toIsoDate: đọc ngày gõ tay ở backoffice', () => {
  it('nhận cả dd/mm/yyyy và yyyy-mm-dd', () => {
    expect(toIsoDate('09/12/2026')).toBe('2026-12-09')
    expect(toIsoDate(' 2026-12-09 ')).toBe('2026-12-09')
  })

  it('bỏ qua ngày không có thật, năm dưới 1000 và chuỗi gõ dở', () => {
    expect(toIsoDate('31/11/2026')).toBe('')
    expect(toIsoDate('29/02/2025')).toBe('')
    expect(toIsoDate('01/01/0999')).toBe('')
    expect(toIsoDate('09/12/20')).toBe('')
  })
})

describe('toDisplayDate', () => {
  it('đổi yyyy-mm-dd sang dd/mm/yyyy, giá trị rỗng hoặc sai trả chuỗi rỗng', () => {
    expect(toDisplayDate('2026-12-09')).toBe('09/12/2026')
    expect(toDisplayDate('')).toBe('')
    expect(toDisplayDate('09/12/2026')).toBe('')
  })
})

describe('presetRange: nút chọn nhanh khoảng thời gian', () => {
  it('tính lùi từ hôm nay, tính cả hôm nay, qua được đầu tháng và đầu năm', () => {
    expect(presetRange(1, '2026-12-09')).toEqual({ from: '2026-12-09', to: '2026-12-09' })
    expect(presetRange(7, '2026-12-03')).toEqual({ from: '2026-11-27', to: '2026-12-03' })
    expect(presetRange(30, '2027-01-10')).toEqual({ from: '2026-12-12', to: '2027-01-10' })
  })
})
