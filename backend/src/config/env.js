require('dotenv').config({ quiet: true })

const nodeEnv = process.env.NODE_ENV || 'development'

// ANSWER_HASH_SECRET chỉ bắt buộc trên production, local dùng giá trị mặc định
const required = [
  'MONGO_URI',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  ...(nodeEnv === 'production' ? ['ANSWER_HASH_SECRET'] : []),
]
const missing = required.filter((key) => !process.env[key])
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  // Mã commit của bản đang chạy, CI gắn vào image lúc build. Chạy local thì là 'dev'
  appVersion: process.env.APP_VERSION || 'dev',
  mongoUri: process.env.MONGO_URI,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:8080',
  // Số proxy đứng trước app (Render = 1)
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  sentryDsn: process.env.SENTRY_DSN,
  jwt: {
    secret: process.env.JWT_SECRET,
    expire: process.env.JWT_EXPIRE || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
  },
  // Khoá HMAC để băm đáp án câu hỏi xác minh
  answerHashSecret: process.env.ANSWER_HASH_SECRET || 'dev-only-answer-hash-secret',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  },
  email: {
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    brevoApiKey: process.env.BREVO_API_KEY,
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  // Key dùng riêng cho server (gợi ý địa chỉ, tra toạ độ), không gửi xuống trình duyệt.
  // Key hiển thị bản đồ ở frontend là key khác, giới hạn theo domain trong VietMap Console
  vietmap: {
    apiKey: process.env.VIETMAP_API_KEY,
  },
  // Secret Cloudflare Turnstile chống bot ở đăng nhập, đăng ký, gửi lại mã, quên mật khẩu. Để trống thì bỏ qua
  turnstileSecret: process.env.TURNSTILE_SECRET_KEY,
}
