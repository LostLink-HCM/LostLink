const assert = require('node:assert/strict')
const { beforeEach, describe, test } = require('node:test')

const { createUser, loginAs, newClient } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed } = require('../helpers/posts')

useTestDb()

const path = '/api/notifications/settings'
let api

beforeEach(async () => {
  await createUser()
  const { client, accessToken } = await loginAs()
  api = authed(client, accessToken)
})

describe('UC46 - Thiết lập thông báo', () => {
  test('mặc định nhận đủ kênh và nhóm thông báo', async () => {
    const res = await api.get(path)
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.data, {
      email: true,
      push: true,
      groups: { trade: true, post: true, system: true },
    })
    assert.equal((await newClient().get(path)).status, 401)
  })

  test('giá trị không phải true/false hoặc nhóm lạ thì báo lỗi, không lưu gì', async () => {
    for (const body of [
      { email: 'false' },
      { push: 1 },
      { groups: { post: 'off' } },
      { groups: { hacker: true } },
      { groups: ['post'] },
    ]) {
      assert.equal((await api.patch(path, body)).status, 422, JSON.stringify(body))
    }
    assert.deepEqual((await api.get(path)).body.data.groups, {
      trade: true,
      post: true,
      system: true,
    })
  })
})
