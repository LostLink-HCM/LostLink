const express = require('express')
const cookieParser = require('cookie-parser')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const env = require('./config/env')
const routes = require('./routes')
const { apiLimiter } = require('./middleware/rateLimiter')
const { notFound, errorHandler } = require('./middleware/errorMiddleware')

const app = express()
app.set('trust proxy', env.trustProxy)

app.use(helmet())
app.use(cors({ origin: env.clientUrl, credentials: true }))
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())
// Chỉ ghi mẫu route, không ghi URL thật vì query string có thể chứa token.
morgan.token('route', (req) => (typeof req.route?.path === 'string' ? req.route.path : '-'))
if (env.nodeEnv !== 'test') {
  app.use(morgan(':remote-addr :method :route :status :response-time ms'))
}

app.use('/api', apiLimiter, routes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
