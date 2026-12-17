const assert = require('node:assert/strict')
const { test } = require('node:test')

const { AVATARS } = require('../../src/seeds/data/avatars')

test('mọi ảnh đại diện mẫu đều có nguồn ghi rõ', () => {
  for (const avatar of Object.values(AVATARS).filter(Boolean)) {
    assert.match(avatar.url, /^https:\/\//)
    assert.ok(avatar.source)
  }
})
