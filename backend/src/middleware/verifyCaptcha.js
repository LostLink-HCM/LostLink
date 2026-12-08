const env = require('../config/env')
const ApiError = require('../utils/ApiError')

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const TIMEOUT_MS = 10_000
// Token Turnstile dài tối đa 2048 ký tự
const MAX_TOKEN_LENGTH = 2048

const captchaUnavailable = (cause) => {
  const error = new ApiError(
    503,
    'Chưa xác minh được, vui lòng thử lại sau ít phút.',
    undefined,
    'CAPTCHA_UNAVAILABLE'
  )
  error.cause = cause
  return error
}

// Kiểm tra token Cloudflare Turnstile mà form gửi kèm trong captchaToken.
// Chưa cấu hình secret (local, test) thì bỏ qua để không chặn môi trường phát triển
const createVerifyCaptcha = (secret) => async (req, res, next) => {
  if (!secret) return next()

  const token = req.body?.captchaToken
  if (typeof token !== 'string' || !token || token.length > MAX_TOKEN_LENGTH) {
    return next(
      new ApiError(400, 'Vui lòng hoàn tất bước xác minh chống bot.', undefined, 'CAPTCHA_REQUIRED')
    )
  }

  let result
  try {
    const cf = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: req.ip }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    result = await cf.json()
  } catch (error) {
    return next(captchaUnavailable(new Error(`Turnstile không phản hồi: ${error.name}`)))
  }

  // Token sai, hết hạn hoặc đã dùng rồi
  if (!result?.success) {
    return next(
      new ApiError(
        400,
        'Xác minh chống bot không thành công, vui lòng thử lại.',
        undefined,
        'CAPTCHA_FAILED'
      )
    )
  }
  next()
}

const verifyCaptcha = createVerifyCaptcha(env.turnstileSecret)

module.exports = { verifyCaptcha, createVerifyCaptcha }
