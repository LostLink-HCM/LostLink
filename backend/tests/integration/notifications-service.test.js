const assert = require('node:assert/strict')
const { beforeEach, describe, mock, test } = require('node:test')

const { Notification } = require('../../src/models')
const { notify } = require('../../src/services/notificationService')
const socket = require('../../src/socket')
const { createUser } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const HOUR = 60 * 60 * 1000
let wallet
let me
let other

beforeEach(async () => {
  wallet = await createWalletCategory()
  me = await createUser()
  other = await createUser({ username: 'nguoikhac', email: 'other@example.com' })
})

const make = (fields, hoursAgo = 0) =>
  Notification.create({
    user: me._id,
    createdAt: new Date(Date.now() - hoursAgo * HOUR),
    ...fields,
  })

describe('notificationService.notify', () => {
  test('bỏ người trùng và chính người gây ra hành động', async () => {
    await notify([me._id, me._id, other._id], {
      type: 'comment',
      actor: other._id,
      text: 'x'.repeat(200),
    })
    const items = await Notification.find().lean()
    assert.deepEqual(
      items.map((item) => String(item.user)),
      [String(me._id)]
    )
    // Đoạn trích ngắn gọn
    assert.ok(items[0].preview.length <= 121)
  })
})

describe('Đẩy thông báo mới qua socket', () => {
  const emit = mock.method(socket, 'emitToUsers', () => {})
  beforeEach(() => emit.mock.resetCalls())

  test('mỗi người nhận được thông báo của mình cùng dạng với API, kèm số chưa đọc', async () => {
    const post = await makePost(me, wallet.category, { title: 'Ví da nâu' })
    await make({ type: 'like', isRead: false })
    await notify([me._id], {
      type: 'comment',
      actor: other._id,
      refType: 'Post',
      refId: post._id,
      text: 'Mình thấy ví này ở chợ',
    })

    assert.equal(emit.mock.callCount(), 1)
    const [users, event, payload] = emit.mock.calls[0].arguments
    assert.deepEqual(users.map(String), [String(me._id)])
    assert.equal(event, 'notification:new')
    assert.equal(payload.unread, 2)
    assert.equal(payload.notification.type, 'comment')
    assert.equal(payload.notification.actor.username, 'nguoikhac')
    assert.equal(payload.notification.text, 'Mình thấy ví này ở chợ')
    assert.equal(payload.notification.preview, 'Mình thấy ví này ở chợ')
    assert.equal(payload.notification.body, '')
    assert.deepEqual(payload.notification.post, {
      available: true,
      title: 'Ví da nâu',
      type: 'lost',
      slug: post.slug,
    })
    assert.deepEqual(Object.keys(payload.notification).sort(), [
      'actor',
      'body',
      'createdAt',
      'id',
      'isRead',
      'post',
      'preview',
      'text',
      'type',
    ])
  })

  test('đẩy qua socket lỗi thì thông báo vẫn được lưu', async () => {
    emit.mock.mockImplementationOnce(() => {
      throw new Error('socket hỏng')
    })
    const error = mock.method(console, 'error', () => {})
    await notify([me._id], { type: 'tip', text: 'Mẹo' })
    error.mock.restore()
    assert.equal(await Notification.countDocuments({ type: 'tip' }), 1)
  })
})
