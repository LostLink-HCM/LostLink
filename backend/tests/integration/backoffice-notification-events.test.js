const assert = require('node:assert/strict')
const { beforeEach, test } = require('node:test')

const { Notification } = require('../../src/models')
const {
  notifyAdminAccountRestricted,
  notifyPendingPost,
} = require('../../src/services/backofficeNotificationEvents')
const { createUser } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

let admin
let moderator
let member

beforeEach(async () => {
  admin = await createUser({
    username: 'notificationadmin',
    email: 'notificationadmin@example.com',
    role: 'admin',
  })
  moderator = await createUser({
    username: 'notificationmod',
    email: 'notificationmod@example.com',
    role: 'moderator',
  })
  member = await createUser({
    username: 'notificationmember',
    email: 'notificationmember@example.com',
  })
})

test('sự kiện bài chờ duyệt và tài khoản bị hạn chế tạo thông báo cho đúng vai trò', async () => {
  const wallet = await createWalletCategory()
  const pending = await makePost(member, wallet.category, {
    code: 'F211126901',
    title: 'Ví cần kiểm duyệt',
    status: 'pending',
  })

  await notifyPendingPost(pending._id)
  await notifyAdminAccountRestricted({
    userId: member._id,
    username: member.username,
    reportCount: 3,
  })

  const [moderatorNotifications, adminNotifications] = await Promise.all([
    Notification.find({ user: moderator._id }).lean(),
    Notification.find({ user: admin._id }).lean(),
  ])
  assert.equal(moderatorNotifications.length, 1)
  assert.equal(moderatorNotifications[0].type, 'post_pending')
  assert.match(moderatorNotifications[0].preview, /F211126901: Ví cần kiểm duyệt/)
  assert.equal(adminNotifications.length, 1)
  assert.equal(adminNotifications[0].type, 'account_restricted')
  assert.match(adminNotifications[0].preview, /notificationmember.*3 người báo cáo/)
})
