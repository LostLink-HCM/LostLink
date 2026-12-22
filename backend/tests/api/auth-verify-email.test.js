const assert = require('node:assert/strict')
const { describe, test } = require('node:test')

const { EmailToken } = require('../../src/models')
const { hashToken } = require('../../src/utils/crypto')
const { lastOtp, newClient, registerPayload, sendVerificationCode } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')

useTestDb()

const EMAIL = 'vana@example.com'
const INVALID_CODE = 'Mã xác thực không đúng hoặc đã hết hạn.'
const TOO_MANY = 'Nhập sai quá nhiều lần, vui lòng yêu cầu mã mới.'

// Đăng ký rồi trả về client và OTP vừa gửi
const registerAndGetOtp = async () => {
  const client = newClient()
  await client.post('/api/auth/register').send(registerPayload()).expect(201)
  return { client, code: lastOtp() }
}

// Một mã 6 số chắc chắn khác mã đúng
const wrongCode = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, '0')

describe('UC07 - Xác thực email', () => {
  test('NFR-02 - OTP xác minh email chỉ được lưu dưới dạng hash', async () => {
    const { code } = await registerAndGetOtp()
    const record = await EmailToken.findOne({ purpose: 'verify' })

    assert.notEqual(record.codeHash, code)
    assert.equal(record.codeHash, hashToken(code))
  })

  test('gửi đồng thời nhiều mã sai cũng chỉ có tối đa 5 lượt được so mã', async () => {
    const { code } = await registerAndGetOtp()

    // Mỗi request một IP khác nhau để không bị rate limit chặn trước
    const results = await Promise.all(
      Array.from({ length: 12 }, () =>
        newClient()
          .post('/api/auth/verify-email')
          .send({ email: EMAIL, code: wrongCode(code) })
      )
    )

    const messages = results.map((res) => res.body.message)
    assert.equal(messages.filter((m) => m === TOO_MANY).length, 1)
    assert.equal(messages.filter((m) => m === INVALID_CODE).length, 11)
    assert.equal(await EmailToken.countDocuments({ purpose: 'verify' }), 0)
  })
})

describe('UC07 - Gửi lại mã xác thực', () => {
  test('email chưa đăng ký vẫn trả thông báo chung, không gửi email', async () => {
    const res = await newClient()
      .post('/api/auth/resend-code')
      .send({ email: 'khongco@example.com' })

    assert.equal(res.status, 200)
    assert.equal(res.body.message, 'Nếu email cần xác thực, mã mới đã được gửi.')
    assert.equal(sendVerificationCode.mock.callCount(), 0)
  })
})
