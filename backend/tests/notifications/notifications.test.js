const assert = require('node:assert/strict')
const { beforeEach, describe, mock, test } = require('node:test')

const { Notification, Post } = require('../../src/models')
const { notify } = require('../../src/services/notificationService')
const socket = require('../../src/socket')
const { createUser, loginAs, newClient } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const HOUR = 60 * 60 * 1000
let wallet
let me
let other
let api

beforeEach(async () => {
  wallet = await createWalletCategory()
  me = await createUser()
  other = await createUser({ username: 'nguoikhac', email: 'other@example.com' })
  const { client, accessToken } = await loginAs()
  api = authed(client, accessToken)
})

// Tạo thông báo với thời điểm cố định để kiểm tra thứ tự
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
    // Không lộ dữ liệu ngoài những gì API danh sách trả về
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

describe('UC47 - Xem trung tâm thông báo', () => {




  test('chỉ trả về thông báo của tài khoản hiện tại', async () => {
    for (let i = 0; i < 3; i += 1) await make({ type: 'tip' }, i)
    await Notification.create({ user: other._id, type: 'tip' })

    const res = await api.get('/api/notifications')
    assert.equal(res.status, 200)
    assert.equal(res.body.data.total, 3)
    assert.equal(res.body.data.items.length, 3)
  })


  test('chưa đăng nhập thì không xem được', async () => {
    assert.equal((await newClient().get('/api/notifications')).status, 401)
    assert.equal((await newClient().get('/api/notifications/unread-count')).status, 401)
  })
})

describe('Thông báo từ các chức năng khác', () => {
  test('Moderator duyệt hoặc từ chối bài thì chủ bài nhận thông báo', async () => {
    await createUser({ username: 'kiemduyet', email: 'mod@example.com', role: 'moderator' })
    const mod = await loginAs('mod@example.com')
    const modApi = authed(mod.client, mod.accessToken)
    const approved = await makePost(me, wallet.category, { title: 'Được duyệt', status: 'pending' })
    const rejected = await makePost(me, wallet.category, { title: 'Bị từ chối', status: 'pending' })

    assert.equal((await modApi.post(`/api/moderator/posts/${approved._id}/approve`)).status, 200)
    const reject = await modApi.post(`/api/moderator/posts/${rejected._id}/reject`, {
      reason: 'Ảnh không rõ món đồ',
    })
    assert.equal(reject.status, 200, JSON.stringify(reject.body))

    const items = (await api.get('/api/notifications')).body.data.items
    const byType = Object.fromEntries(items.map((item) => [item.type, item]))
    assert.equal(byType.post_approved.post.title, 'Được duyệt')
    assert.equal(byType.post_approved.post.available, true)
    assert.equal(byType.post_rejected.text, 'Ảnh không rõ món đồ')
    // Chủ bài vẫn mở được bài bị từ chối của mình
    assert.equal(byType.post_rejected.post.available, true)
    assert.equal((await Post.findById(rejected._id)).status, 'rejected')
  })
})
