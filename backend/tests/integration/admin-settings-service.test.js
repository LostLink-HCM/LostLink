const assert = require('node:assert/strict')
const { beforeEach, test } = require('node:test')

const { AuditLog, QuickReply, SystemConfig } = require('../../src/models')
const { DEFAULT_SETTINGS } = require('../../src/config/systemSettings')
const settingsService = require('../../src/services/adminSettingsService')
const { seedSystemSettings } = require('../../src/seeds/systemSettingsSeed')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed } = require('../helpers/posts')

useTestDb()

const path = '/api/admin/settings'
let admin
let adminApi

beforeEach(async () => {
  admin = await createUser({
    username: 'settingsadmin',
    email: 'settingsadmin@example.com',
    role: 'admin',
  })
  const session = await loginAs(admin.email)
  adminApi = authed(session.client, session.accessToken)
})

const snapshot = async () => ({
  configs: await SystemConfig.find().sort({ key: 1 }).lean(),
  replies: await QuickReply.find().select('+normalizedText').sort({ _id: 1 }).lean(),
  logs: await AuditLog.find({ entityType: { $in: ['SystemConfig', 'QuickReply'] } })
    .sort({ _id: 1 })
    .lean(),
})

const initialize = async () => {
  const response = await adminApi.post(path + '/initialize', {})
  assert.equal(response.status, 200)
  return response.body.data
}

test('seed bổ sung dữ liệu thiếu, giữ cấu hình hiện có và chạy lại không nhân đôi', async () => {
  await SystemConfig.create({ key: 'paginationPageSize', value: '7' })
  await SystemConfig.create({ key: 'stats.deletedReturnedPosts', value: '42' })
  await seedSystemSettings()
  const result = (await adminApi.get(path)).body.data
  assert.deepEqual(result.values, { ...DEFAULT_SETTINGS, paginationPageSize: 7 })
  assert.deepEqual(result.missing, { values: [], quickReplies: [] })
  assert.deepEqual(result.updatedBy, { id: admin.id, username: admin.username })
  assert.equal(await QuickReply.countDocuments(), 5)
  assert.equal((await SystemConfig.findOne({ key: 'reportDays' })).value, '5')
  const log = await AuditLog.findOne({ action: 'initialize' })
  assert.equal(String(log.actor), admin.id)

  const before = await snapshot()
  await seedSystemSettings()
  await initialize()
  assert.deepEqual(await snapshot(), before)
  assert.equal((await SystemConfig.findOne({ key: 'stats.deletedReturnedPosts' })).value, '42')
})

test('lỗi lưu audit hoàn lại cấu hình/mẫu và giữ nguyên dữ liệu đã lưu', async (t) => {
  await initialize()
  const before = await snapshot()
  const failure = new Error('Simulated audit failure')
  t.mock.method(AuditLog.prototype, 'save', async () => {
    throw failure
  })
  for (const save of [
    () => settingsService.updateSettings('pagination', { paginationPageSize: 3 }, admin),
    () =>
      settingsService.updateQuickReplies({ user: [{ text: 'Nội dung mới' }], internal: [] }, admin),
  ]) {
    await assert.rejects(save, failure)
    assert.deepEqual(await snapshot(), before)
  }
})
