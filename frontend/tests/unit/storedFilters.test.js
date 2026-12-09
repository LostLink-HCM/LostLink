import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clearStoredFilters,
  readStoredFilters,
  writeStoredFilters,
} from '../../src/lib/backoffice/storedFilters.js'

// sessionStorage tối giản cho môi trường node
class MemoryStorage {
  #items = new Map()
  get length() {
    return this.#items.size
  }
  key(index) {
    return [...this.#items.keys()][index] ?? null
  }
  getItem(name) {
    return this.#items.has(name) ? this.#items.get(name) : null
  }
  setItem(name, value) {
    this.#items.set(name, String(value))
  }
  removeItem(name) {
    this.#items.delete(name)
  }
}

const DEFAULTS = { status: '', query: '', from: '', to: '' }

describe('bộ lọc đã nhớ của trang quản trị', () => {
  let storage

  beforeEach(() => {
    storage = new MemoryStorage()
    vi.stubGlobal('window', { sessionStorage: storage })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('chưa lưu gì thì trả về bộ lọc mặc định', () => {
    expect(readStoredFilters('/moderator', DEFAULTS)).toEqual(DEFAULTS)
  })

  it('lưu rồi đọc lại đúng theo từng trang', () => {
    writeStoredFilters('/moderator', { ...DEFAULTS, status: 'pending' }, DEFAULTS)
    expect(readStoredFilters('/moderator', DEFAULTS)).toEqual({ ...DEFAULTS, status: 'pending' })
    expect(readStoredFilters('/admin/posts', DEFAULTS)).toEqual(DEFAULTS)
  })

  it('bộ lọc trở về mặc định thì xóa khỏi bộ nhớ', () => {
    writeStoredFilters('/moderator', { ...DEFAULTS, query: 'ví' }, DEFAULTS)
    writeStoredFilters('/moderator', DEFAULTS, DEFAULTS)
    expect(storage.length).toBe(0)
  })

  it('bỏ qua khóa lạ, sai kiểu hoặc dữ liệu hỏng', () => {
    storage.setItem(
      'll.filters:/moderator',
      JSON.stringify({ status: 'pending', query: 5, extra: 'x' })
    )
    expect(readStoredFilters('/moderator', DEFAULTS)).toEqual({ ...DEFAULTS, status: 'pending' })
    storage.setItem('ll.filters:/moderator', '{hỏng')
    expect(readStoredFilters('/moderator', DEFAULTS)).toEqual(DEFAULTS)
  })

  it('xóa mọi bộ lọc đã nhớ, giữ dữ liệu khác', () => {
    writeStoredFilters('/moderator', { ...DEFAULTS, status: 'pending' }, DEFAULTS)
    writeStoredFilters('/admin/users', { ...DEFAULTS, query: 'an' }, DEFAULTS)
    storage.setItem('other', '1')
    clearStoredFilters()
    expect(storage.length).toBe(1)
    expect(storage.getItem('other')).toBe('1')
  })

  it('không có sessionStorage thì vẫn chạy, chỉ không nhớ', () => {
    vi.stubGlobal('window', {})
    expect(() =>
      writeStoredFilters('/moderator', { ...DEFAULTS, status: 'x' }, DEFAULTS)
    ).not.toThrow()
    expect(readStoredFilters('/moderator', DEFAULTS)).toEqual(DEFAULTS)
    expect(() => clearStoredFilters()).not.toThrow()
  })
})
