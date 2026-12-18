const assert = require('node:assert/strict')
const { test } = require('node:test')

const { quarterRange } = require('../../src/services/statsService')

test('quý tính theo giờ Việt Nam', () => {
  // 17h UTC ngày 30/9 là 0h ngày 1/10 ở Việt Nam
  const { start, end } = quarterRange(Date.parse('2026-09-30T17:00:00Z'))
  assert.equal(start.toISOString(), '2026-09-30T17:00:00.000Z')
  assert.equal(end.toISOString(), '2026-12-31T17:00:00.000Z')
})
