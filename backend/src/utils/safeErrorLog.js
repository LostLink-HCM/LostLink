const SAFE_ERROR_NAMES = new Set([
  'Error',
  'TypeError',
  'ReferenceError',
  'RangeError',
  'SyntaxError',
  'URIError',
  'AggregateError',
  'ValidationError',
  'CastError',
  'MongoServerError',
  'MongoNetworkError',
  'ApiError',
])

const SAFE_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EAUTH',
  'ESOCKET',
  'ENOENT',
  'EACCES',
])

const SAFE_CONTEXTS = new Set([
  'api-request',
  'server-startup',
  'account-purge',
  'account-purge-item',
  'account-deletion-email',
  'trade-reminder',
  'trade-reminder-email',
  'overdue-report-reminder',
  'delayed-contact-reminder',
  'category-frequency-recalculation',
  'sync-indexes',
  'seeding',
  'category-archive-notification',
  'moderator-role-notification',
  'verification-email',
  'password-reset-email',
  'email-change-code',
  'backoffice-notification',
  'claim-contact-notification',
  'claim-contact-email',
  'contact-reminder-email',
  'cloudinary-delete',
  'post-approval-followup',
  'report-resolution-notification',
  'socket-notification',
  'post-draft-delete',
  'vietmap-fallback',
])

const safeErrorName = (error) => {
  try {
    const name = error?.name
    return SAFE_ERROR_NAMES.has(name) ? name : 'Error'
  } catch {
    return 'Error'
  }
}

const safeErrorCode = (error) => {
  try {
    const code = error?.code
    if (Number.isInteger(code) && code >= 0 && code <= 99999) return String(code)
    return SAFE_ERROR_CODES.has(code) ? code : null
  } catch {
    return null
  }
}

const safeContext = (context) => (SAFE_CONTEXTS.has(context) ? context : 'unknown')

// Lấy vị trí gọi hàm log từ stack mới, không đọc stack của lỗi gốc.
const logSite = () => {
  const line = new Error().stack?.split('\n')[4]
  const match = line?.match(/([A-Za-z0-9._-]+\.js):(\d+):\d+\)?$/)
  return match ? `${match[1]}:${match[2]}` : null
}

const safeLogLine = (context, error) => {
  const code = safeErrorCode(error)
  const site = logSite()
  return `${safeContext(context)} (${safeErrorName(error)}${code ? ` ${code}` : ''})${site ? ` ${site}` : ''}`
}

// Context chỉ nhận nhãn cố định; không truyền nội dung request hay lỗi gốc vào log.
const logError = (context, error) => {
  console.error(`[server-error] ${safeLogLine(context, error)}`)
}

const logWarning = (context, error) => {
  console.warn(`[server-warning] ${safeLogLine(context, error)}`)
}

module.exports = { logError, logWarning }
