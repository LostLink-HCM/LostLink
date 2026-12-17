const assert = require('node:assert/strict')
const { beforeEach, mock, test } = require('node:test')

const { Notification } = require('../../src/models')
const { notify } = require('../../src/services/notificationService')
const socket = require('../../src/socket')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed } = require('../helpers/posts')

useTestDb()

let me
let api

beforeEach(async () => {
  me = await createUser()
  const { client, accessToken } = await loginAs()
  api = authed(client, accessToken)
})

test('nhóm đã tắt không tạo thông báo; sự kiện đẩy giữ thiết lập riêng từng người nhận', async () => {
  const emit = mock.method(socket, 'emitToUsers', () => {})
  const other = await createUser({ username: 'nguoikhac', email: 'other@example.com' })
  await api.patch('/api/notifications/settings', { push: false, groups: { post: false } })

  await notify([me._id, other._id], { type: 'comment', text: 'Bình luận' })
  await notify([me._id, other._id], { type: 'match', text: 'Gợi ý' })

  const mine = await Notification.find({ user: me._id }).lean()
  assert.deepEqual(
    mine.map((item) => item.type),
    ['match']
  )
  assert.equal(await Notification.countDocuments({ user: other._id }), 2)

  const pushOf = (userId) =>
    emit.mock.calls
      .filter((call) => String(call.arguments[0][0]) === String(userId))
      .map((call) => call.arguments[2].push)
  assert.deepEqual(pushOf(me._id), [false])
  assert.deepEqual(pushOf(other._id), [true, true])
  emit.mock.restore()
})
