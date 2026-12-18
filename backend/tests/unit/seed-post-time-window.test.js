const assert = require('node:assert/strict')
const { describe, test } = require('node:test')

const { timeWindowOf } = require('../../src/seeds/postSeed')

const iso = (value) => new Date(value).toISOString()

describe('timeWindowOf: khung thời gian theo ngày và buổi', () => {
  test('buổi đã qua lúc đăng thì lấy trong ngày đăng, kết thúc không quá lúc đăng', () => {
    const postedAt = new Date('2026-11-05T20:30:00+07:00')
    const window = timeWindowOf({ dayPart: 'evening' }, postedAt)
    assert.equal(iso(window.timeFrom), iso('2026-11-05T18:00:00+07:00'))
    assert.equal(iso(window.timeTo), iso(postedAt))

    const morning = timeWindowOf({ dayPart: 'morning' }, postedAt)
    assert.equal(iso(morning.timeTo), iso('2026-11-05T10:59:59.999+07:00'))
  })

  test('buổi chưa tới lúc đăng thì lấy buổi đó của hôm trước; daysBefore lùi theo ngày', () => {
    const postedAt = new Date('2026-11-05T07:00:00+07:00')
    assert.equal(
      iso(timeWindowOf({ dayPart: 'evening' }, postedAt).timeFrom),
      iso('2026-11-04T18:00:00+07:00')
    )
    // 2 giờ sáng vẫn thuộc Ban đêm của hôm trước
    const night = timeWindowOf({ dayPart: 'night' }, new Date('2026-11-05T02:00:00+07:00'))
    assert.equal(iso(night.timeFrom), iso('2026-11-04T22:00:00+07:00'))
    assert.equal(
      iso(timeWindowOf({ dayPart: 'afternoon', daysBefore: 1 }, postedAt).timeFrom),
      iso('2026-11-04T14:00:00+07:00')
    )
    // Cả ngày bắt đầu lúc 0 giờ của ngày đăng
    assert.equal(
      iso(timeWindowOf({ dayPart: '' }, postedAt).timeFrom),
      iso('2026-11-05T00:00:00+07:00')
    )
  })

  test('buổi sai tên thì báo lỗi khi seed', () => {
    assert.throws(() => timeWindowOf({ title: 'X', dayPart: 'sang' }, new Date()), /dayPart/)
  })
})
