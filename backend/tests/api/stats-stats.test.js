const assert = require('node:assert/strict')
const { beforeEach, describe, test } = require('node:test')

const { Conversation, SystemConfig } = require('../../src/models')
const { DELETED_RETURNS_KEY } = require('../../src/services/returnService')
const { createUser, newClient } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { DAY, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

let wallet
let users

const returnedAt = (date) => ({
  status: 'returned',
  statusHistory: [{ status: 'returned', changedAt: date }],
})

const returnFoundItem = async (owner, date) => {
  const post = await makePost(owner, wallet.category, { type: 'found', ...returnedAt(date) })
  await trade(post, users['dung.q7'])
  return post
}

const trade = (post, other) =>
  Conversation.create({
    kind: 'trade',
    post: post._id,
    participants: [{ user: post.owner }, { user: other._id }],
    confirmedLost: true,
    confirmedFound: true,
  })

beforeEach(async () => {
  wallet = await createWalletCategory()
  users = {}
  for (const name of ['an.q1', 'binh.q3', 'chi.q5', 'dung.q7']) {
    users[name] = await createUser({ username: name, email: `${name}@example.com` })
  }
})

describe('UC05 - Bảng vinh danh theo quý', () => {
  test('API công khai cho Guest; quý chưa có lượt trao trả thì bảng trống', async () => {
    const empty = await newClient().get('/api/stats/leaderboard')
    assert.equal(empty.status, 200)
    assert.deepEqual(empty.body.data.leaders, [])

    await makePost(users['chi.q5'], wallet.category, { type: 'found', ...returnedAt(new Date()) })
    const selfMarked = await newClient().get('/api/stats/leaderboard')
    assert.deepEqual(selfMarked.body.data.leaders, [])

    await returnFoundItem(users['an.q1'], new Date())
    await returnFoundItem(users['binh.q3'], new Date())
    const res = await newClient().get('/api/stats/leaderboard?limit=1')
    assert.equal(res.body.data.leaders.length, 1)
    // Bằng điểm thì xếp theo tên, cùng hạng 1
    assert.equal(res.body.data.leaders[0].username, 'an.q1')
    assert.equal(res.body.data.leaders[0].rank, 1)
    assert.equal(res.body.data.leaders[0].email, undefined)
    assert.equal((await newClient().get('/api/stats/leaderboard?limit=500')).status, 422)
  })
})

describe('UC05 - Thống kê cộng đồng', () => {
  test('số tin đã đăng, đồ đã trao trả, tỷ lệ thành công và thời gian trao trả trung bình', async () => {
    const owner = users['an.q1']
    const now = Date.now()
    // Hai bài trao trả sau 1 và 3 ngày; bài chờ duyệt, bị từ chối không tính
    for (const days of [3, 1]) {
      const post = await makePost(owner, wallet.category, {
        createdAt: new Date(now - 4 * DAY),
        ...returnedAt(new Date(now - days * DAY)),
      })
      await trade(post, users['binh.q3'])
    }
    await makePost(owner, wallet.category, returnedAt(new Date(now - DAY)))
    await makePost(owner, wallet.category)
    await makePost(owner, wallet.category, { status: 'closed' })
    await makePost(owner, wallet.category, { status: 'pending' })
    await makePost(owner, wallet.category, { status: 'rejected' })
    await SystemConfig.create({ key: DELETED_RETURNS_KEY, value: '1' })

    const res = await newClient().get('/api/stats/community')
    assert.equal(res.status, 200)
    const { posted, returned, matchRate, avgReturnDays } = res.body.data
    assert.equal(posted, 6)
    assert.equal(returned, 3)
    assert.equal(matchRate, 3 / 6)
    assert.ok(Math.abs(avgReturnDays - 2) < 0.01, String(avgReturnDays))
  })

  test('chưa có bài nào thì tỷ lệ là 0 và chưa có thời gian trung bình', async () => {
    const res = await newClient().get('/api/stats/community')
    assert.deepEqual(res.body.data, { posted: 0, returned: 0, matchRate: 0, avgReturnDays: null })
  })
})
