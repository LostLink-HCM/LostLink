const assert = require('node:assert/strict')
const { describe, test } = require('node:test')

const { AuditLog } = require('../../src/models')
const { logError, logWarning } = require('../../src/utils/safeErrorLog')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed } = require('../helpers/posts')

useTestDb()

describe('NFR-14 - bảo vệ log lỗi và audit log chỉ đọc', () => {
  test('log lỗi server không ghi message, stack, code hoặc context có dữ liệu bí mật', (t) => {
    const errorLines = []
    const warningLines = []
    t.mock.method(console, 'error', (...args) => errorLines.push(args.join(' ')))
    t.mock.method(console, 'warn', (...args) => warningLines.push(args.join(' ')))

    const secrets = ['plain-password', 'otp-123456', 'jwt-secret-token']
    const error = new Error(`password=${secrets[0]} otp=${secrets[1]} token=${secrets[2]}`)
    error.stack = `Error: ${secrets.join(' ')}`
    error.code = secrets[2]
    const unsafeContext = `request-${secrets[0]}`

    logError(unsafeContext, error)
    logWarning(unsafeContext, error)

    assert.equal(errorLines.length, 1)
    assert.equal(warningLines.length, 1)
    assert.match(errorLines[0], /^\[server-error\] unknown \(Error\)/)
    assert.match(warningLines[0], /^\[server-warning\] unknown \(Error\)/)
    for (const secret of secrets) {
      assert.equal(errorLines[0].includes(secret), false)
      assert.equal(warningLines[0].includes(secret), false)
    }
  })

  test('endpoint audit log không hỗ trợ ghi, sửa hoặc xóa bản ghi', async () => {
    const admin = await createUser({
      username: 'nf14_admin',
      email: 'nf14-admin@example.com',
      role: 'admin',
    })
    const session = await loginAs(admin.email)
    const adminApi = authed(session.client, session.accessToken)
    const entry = await AuditLog.create({
      actor: admin._id,
      actorRole: 'admin',
      action: 'update',
      entityType: 'User',
      entityId: admin._id,
      detail: { summary: 'Giá trị ban đầu' },
    })
    const original = await AuditLog.findById(entry._id).lean()
    const path = '/api/admin/audit-logs'

    const responses = await Promise.all([
      adminApi.post(path, { action: 'delete' }),
      adminApi.put(path, { action: 'delete' }),
      adminApi.patch(`${path}/${entry._id}`, { action: 'delete' }),
      adminApi.delete(`${path}/${entry._id}`),
    ])

    assert.deepEqual(
      responses.map((response) => response.status),
      [404, 404, 404, 404]
    )
    assert.equal(await AuditLog.countDocuments(), 1)
    assert.deepEqual(await AuditLog.findById(entry._id).lean(), original)
  })
})
