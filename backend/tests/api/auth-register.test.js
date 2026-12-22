const assert = require('node:assert/strict')
const { describe, test } = require('node:test')
const bcrypt = require('bcryptjs')

const { User } = require('../../src/models')
const { newClient, registerPayload } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')

useTestDb()

const register = (overrides) =>
  newClient().post('/api/auth/register').send(registerPayload(overrides))

describe('UC06 - Đăng ký tài khoản', () => {
  test('mặc định nhận email thông báo khi không gửi emailOptIn', async () => {
    const { emailOptIn: _omit, ...payload } = registerPayload()
    await newClient().post('/api/auth/register').send(payload).expect(201)

    const user = await User.findOne({ email: payload.email })
    assert.equal(user.emailOptIn, true)
  })

  test('NFR-02 - mật khẩu đăng ký được lưu bằng bcrypt', async () => {
    const payload = registerPayload({ email: 'password-hash@example.com' })
    await register(payload).expect(201)

    const user = await User.findOne({ email: payload.email }).select('+passwordHash')

    assert.notEqual(user.passwordHash, payload.password)
    assert.match(user.passwordHash, /^\$2[aby]\$/)
    assert.equal(await bcrypt.compare(payload.password, user.passwordHash), true)
  })

  test('hai request cùng username gửi cùng lúc thì chỉ một request thành công', async () => {
    const results = await Promise.all([
      register({ email: 'a1@example.com', username: 'trungten' }),
      register({ email: 'a2@example.com', username: 'TrungTen' }),
    ])

    assert.deepEqual(results.map((res) => res.status).sort(), [201, 409])
    const conflict = results.find((res) => res.status === 409)
    assert.equal(conflict.body.message, 'Tên người dùng đã được sử dụng.')
    assert.equal(await User.countDocuments(), 1)
  })

  test('bỏ qua field lạ gửi kèm, không tự đặt được role hay trạng thái xác thực', async () => {
    await register({ role: 'admin', emailVerifiedAt: new Date().toISOString() }).expect(201)

    const user = await User.findOne({ email: 'vana@example.com' })
    assert.equal(user.role, 'user')
    assert.equal(user.emailVerifiedAt, null)
  })
})
