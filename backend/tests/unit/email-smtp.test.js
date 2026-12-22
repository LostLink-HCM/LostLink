const assert = require('node:assert/strict')
const nodemailer = require('nodemailer')
const { mock, test } = require('node:test')

const env = require('../../src/config/env')
const emailService = require('../../src/services/emailService')

test('gửi email qua SMTP Gmail với TLS và thông tin xác thực cấu hình', async (t) => {
  const previous = { ...env.email }
  let transportOptions
  let sentMessage
  const createTransport = mock.method(nodemailer, 'createTransport', (options) => {
    transportOptions = options
    return {
      async sendMail(message) {
        sentMessage = message
        return { messageId: 'test-message-id' }
      },
    }
  })
  t.after(() => {
    Object.assign(env.email, previous)
    createTransport.mock.restore()
  })

  Object.assign(env.email, {
    host: 'smtp.gmail.com',
    port: 587,
    user: 'lostlink.test@gmail.com',
    pass: 'gmail-app-password-test',
    from: 'lostlink.test@gmail.com',
    brevoApiKey: '',
  })

  await emailService.sendVerificationCode({
    to: 'user@example.com',
    code: '123456',
    minutes: 10,
  })

  assert.deepEqual(transportOptions, {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: { user: 'lostlink.test@gmail.com', pass: 'gmail-app-password-test' },
  })
  assert.equal(sentMessage.from, 'LostLink <lostlink.test@gmail.com>')
  assert.equal(sentMessage.to, 'user@example.com')
  assert.equal(sentMessage.subject, 'Mã xác thực LostLink')
  assert.match(sentMessage.text, /123456/)
})
