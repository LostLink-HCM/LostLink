const assert = require('node:assert/strict')
const { afterEach, describe, mock, test } = require('node:test')

const { createVerifyCaptcha } = require('../../src/middleware/verifyCaptcha')

const verify = createVerifyCaptcha('test-turnstile-secret')

// Chạy middleware, trả về lỗi truyền cho next (undefined nếu cho qua)
const run = (middleware, body) =>
  new Promise((resolve) => {
    middleware({ body, ip: '203.0.113.5' }, {}, resolve)
  })

const cloudflareReturns = (payload) =>
  mock.method(globalThis, 'fetch', async () => ({ json: async () => payload }))

describe('Kiểm tra token Cloudflare Turnstile', () => {
  afterEach(() => mock.restoreAll())

  test('chưa cấu hình secret thì cho qua, không gọi Cloudflare', async () => {
    const fetchMock = cloudflareReturns({ success: false })

    assert.equal(await run(createVerifyCaptcha(''), {}), undefined)
    assert.equal(fetchMock.mock.callCount(), 0)
  })

  test('thiếu token hoặc token không phải chuỗi', async () => {
    const fetchMock = cloudflareReturns({ success: true })

    for (const body of [{}, { captchaToken: '' }, { captchaToken: 123 }]) {
      const err = await run(verify, body)
      assert.equal(err.statusCode, 400)
      assert.equal(err.errorCode, 'CAPTCHA_REQUIRED')
    }
    assert.equal(fetchMock.mock.callCount(), 0)
  })

  test('token quá dài bị chặn trước khi gửi sang Cloudflare', async () => {
    const fetchMock = cloudflareReturns({ success: true })

    const err = await run(verify, { captchaToken: 'x'.repeat(2049) })
    assert.equal(err.errorCode, 'CAPTCHA_REQUIRED')
    assert.equal(fetchMock.mock.callCount(), 0)
  })

  test('token hợp lệ: gửi secret, token và IP sang Cloudflare rồi cho qua', async () => {
    const fetchMock = cloudflareReturns({ success: true })

    assert.equal(await run(verify, { captchaToken: 'good-token' }), undefined)

    const [url, options] = fetchMock.mock.calls[0].arguments
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.deepEqual(JSON.parse(options.body), {
      secret: 'test-turnstile-secret',
      response: 'good-token',
      remoteip: '203.0.113.5',
    })
  })

  test('Cloudflare từ chối token (sai, hết hạn hoặc đã dùng)', async () => {
    cloudflareReturns({ success: false, 'error-codes': ['timeout-or-duplicate'] })

    const err = await run(verify, { captchaToken: 'used-token' })
    assert.equal(err.statusCode, 400)
    assert.equal(err.errorCode, 'CAPTCHA_FAILED')
  })

  test('Cloudflare không phản hồi thì báo 503', async () => {
    mock.method(globalThis, 'fetch', async () => {
      throw new DOMException('timed out', 'TimeoutError')
    })

    const err = await run(verify, { captchaToken: 'good-token' })
    assert.equal(err.statusCode, 503)
    assert.equal(err.errorCode, 'CAPTCHA_UNAVAILABLE')
  })
})
