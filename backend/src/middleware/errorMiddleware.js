const Sentry = require('@sentry/node')
const ApiError = require('../utils/ApiError')
const { logError } = require('../utils/safeErrorLog')
const env = require('../config/env')

function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`))
}
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'

  if (err.name === 'ValidationError') {
    statusCode = 400
  } else if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path}`
  } else if (err.code === 11000) {
    // Không nêu tên field bị trùng để tránh lộ cấu trúc CSDL
    statusCode = 409
    message = 'Đã có lỗi xảy ra, vui lòng thử lại.'
  } else if (err.type === 'entity.too.large') {
    message = 'Dữ liệu gửi lên quá lớn.'
  } else if (err.type === 'entity.parse.failed') {
    message = 'Dữ liệu gửi lên không đúng định dạng JSON.'
  }

  // Chỉ báo lỗi server lên Sentry, lỗi 4xx là lỗi của người dùng
  if (statusCode >= 500) {
    logError('api-request', err)
    Sentry.captureException(err)
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && env.nodeEnv === 'production' ? 'Internal server error' : message,
    ...(err.errorCode && { code: err.errorCode }),
    ...(err.details && { details: err.details }),
    ...(env.nodeEnv !== 'production' && statusCode >= 500 && { stack: err.stack }),
  })
}

module.exports = { notFound, errorHandler }
