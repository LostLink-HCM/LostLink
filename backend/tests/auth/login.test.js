const assert = require('node:assert/strict')
const { describe, test } = require('node:test')

const { Session } = require('../../src/models')
const { PASSWORD, createUser, newClient, refreshCookieOf } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')

useTestDb()

const login = (body) => newClient().post('/api/auth/login').send(body)

describe('UC08 - Đăng nhập', () => {
  test('đúng email và mật khẩu: tạo phiên, access token trong body, refresh token trong cookie', async () => {
    const user = await createUser()

    const res = await login({ email: 'ThiB@Example.com', password: PASSWORD })

    assert.equal(res.status, 200)
    assert.equal(res.body.data.user.email, 'thib@example.com')
    assert.equal(res.body.data.user.passwordHash, undefined)
    assert.ok(res.body.data.accessToken)
    const cookie = refreshCookieOf(res)
    assert.match(cookie, /HttpOnly/)
    assert.match(cookie, /SameSite=Strict/)
    assert.match(cookie, /Path=\/api\/auth/)
    assert.equal(await Session.countDocuments({ user: user._id }), 1)
  })




})
