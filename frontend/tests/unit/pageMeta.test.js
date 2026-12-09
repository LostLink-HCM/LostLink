import { describe, expect, it } from 'vitest'

import { toMetaDescription } from '../../src/hooks/usePageMeta.js'

describe('toMetaDescription', () => {
  it('giữ nguyên mô tả ngắn, gộp khoảng trắng và xuống dòng', () => {
    expect(toMetaDescription('  Mất ví\n\nda   màu nâu ')).toBe('Mất ví da màu nâu')
  })

  it('cắt mô tả dài theo từ, không quá 155 ký tự và thêm dấu …', () => {
    const result = toMetaDescription('chiếc ví da '.repeat(30))
    expect(result.length).toBeLessThanOrEqual(155)
    expect(result.endsWith('…')).toBe(true)
    expect(result).not.toMatch(/\s…$/)
    expect('chiếc ví da '.repeat(30)).toContain(result.slice(0, -1))
  })

  it('mô tả rỗng hoặc thiếu trả chuỗi rỗng', () => {
    expect(toMetaDescription('')).toBe('')
    expect(toMetaDescription(undefined)).toBe('')
  })
})
