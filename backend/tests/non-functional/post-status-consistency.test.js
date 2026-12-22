const assert = require('node:assert/strict')
const { describe, test } = require('node:test')

const { AuditLog, Post } = require('../../src/models')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

describe('NF08 - tính nhất quán trạng thái và lịch sử', () => {
  test('lỗi ghi audit log hoàn tác trạng thái và lịch sử của Admin lẫn Moderator', async (t) => {
    const { category } = await createWalletCategory()
    const owner = await createUser({ username: 'nf08owner', email: 'nf08owner@example.com' })
    const admin = await createUser({
      username: 'nf08admin',
      email: 'nf08admin@example.com',
      role: 'admin',
    })
    const moderator = await createUser({
      username: 'nf08mod',
      email: 'nf08mod@example.com',
      role: 'moderator',
    })
    const adminSession = await loginAs(admin.email)
    const moderatorSession = await loginAs(moderator.email)
    const adminApi = authed(adminSession.client, adminSession.accessToken)
    const moderatorApi = authed(moderatorSession.client, moderatorSession.accessToken)
    const history = [{ status: 'pending', changedBy: owner._id }]
    const adminPost = await makePost(owner, category, { status: 'pending', statusHistory: history })
    const moderatorPost = await makePost(owner, category, {
      status: 'pending',
      statusHistory: history,
    })
    const cases = [
      {
        post: adminPost,
        api: adminApi,
        path: `/api/backoffice/posts/${adminPost.id}/status`,
        body: { status: 'searching' },
      },
      {
        post: moderatorPost,
        api: moderatorApi,
        path: `/api/moderator/posts/${moderatorPost.id}/approve`,
      },
    ]
    const before = await Promise.all(cases.map(({ post }) => Post.findById(post.id).lean()))

    t.mock.method(AuditLog.prototype, 'save', async () => {
      throw new Error('Simulated audit log write failure')
    })
    t.mock.method(console, 'error', () => {})

    for (const [index, item] of cases.entries()) {
      const response = item.body
        ? await item.api.patch(item.path, item.body)
        : await item.api.post(item.path)

      assert.equal(response.status, 500)
      const saved = await Post.findById(item.post.id).lean()
      assert.equal(saved.status, before[index].status)
      assert.deepEqual(saved.statusHistory, before[index].statusHistory)
    }

    assert.equal(await AuditLog.countDocuments({ entityType: 'Post' }), 0)
  })
})
