import { describe, expect, it } from 'vitest'

import { activeFilterLabels } from '../../src/components/backoffice/stickyToolbar.js'

const DEFAULTS = { query: '', status: '', from: '', to: '' }

describe('activeFilterLabels: nhãn và số bộ lọc đang chọn ở backoffice', () => {
  it('khoảng thời gian đủ hai đầu chỉ tính là một bộ lọc', () => {
    expect(
      activeFilterLabels(
        { ...DEFAULTS, status: 'pending', from: '2026-12-03', to: '2026-12-09' },
        DEFAULTS
      )
    ).toEqual(['pending', '03/12/2026 – 09/12/2026'])
  })

  it('cùng một ngày hoặc chỉ có một đầu thì hiện gọn', () => {
    expect(
      activeFilterLabels({ ...DEFAULTS, from: '2026-12-09', to: '2026-12-09' }, DEFAULTS)
    ).toEqual(['09/12/2026'])
    expect(activeFilterLabels({ ...DEFAULTS, from: '2026-12-03' }, DEFAULTS)).toEqual([
      'Từ 03/12/2026',
    ])
    expect(activeFilterLabels({ ...DEFAULTS, to: '2026-12-09' }, DEFAULTS)).toEqual([
      'Đến 09/12/2026',
    ])
  })

  it('bỏ qua bộ lọc trống hoặc bằng mặc định, ô tìm kiếm hiện trong ngoặc kép', () => {
    expect(activeFilterLabels({ ...DEFAULTS, query: '  ' }, DEFAULTS)).toEqual([])
    expect(activeFilterLabels({ ...DEFAULTS, query: ' ví ' }, DEFAULTS)).toEqual(['“ví”'])
  })
})

describe('activeFilterLabels bỏ qua thứ tự sắp xếp', () => {
  it('đổi sắp xếp không tính là bộ lọc', () => {
    const defaults = { query: '', sort: 'newest' }
    expect(activeFilterLabels({ query: '', sort: 'oldest' }, defaults, { sort: () => '' })).toEqual(
      []
    )
  })
})
