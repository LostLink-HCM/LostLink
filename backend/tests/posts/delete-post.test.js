const assert = require('node:assert/strict')
const { afterEach, beforeEach, describe, mock, test } = require('node:test')

const {
  Conversation,
  SystemConfig,
  User,
} = require('../../src/models')
const imageService = require('../../src/services/imageService')
const {
  DELETED_RETURNS_KEY,
  deletedReturnedPosts,
  refreshReturnCount,
} = require('../../src/services/returnService')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const deleteImages = mock.method(imageService, 'deleteImages', async () => {})

afterEach(() => deleteImages.mock.resetCalls())

let wallet
let owner
let other
let api

beforeEach(async () => {
  wallet = await createWalletCategory()
  owner = await createUser()
  other = await createUser({ username: 'nguoinhat', email: 'other@example.com' })
  const { client, accessToken } = await loginAs()
  api = authed(client, accessToken)
})

const trade = (post, fields = {}) =>
  Conversation.create({
    kind: 'trade',
    post: post._id,
    participants: [{ user: owner._id }, { user: other._id }],
    ...fields,
  })

describe('UC26 - Xóa bài đăng', () => {


  test('bài Đã trao trả: không trừ số trao trả của người trả đồ và của cộng đồng', async () => {
    const lost = await makePost(owner, wallet.category, { status: 'returned' })
    const done = await trade(lost, { confirmedLost: true, confirmedFound: true })
    assert.equal(await refreshReturnCount(other._id), 1)

    assert.equal((await api.delete(`/api/posts/${lost._id}`)).status, 200)

    // Hội thoại đã trao trả xong không bị khoá
    assert.equal((await Conversation.findById(done._id)).status, 'open')
    assert.equal(await refreshReturnCount(other._id), 1)
    assert.equal((await User.findById(other._id)).returnCount, 1)
    assert.equal(await deletedReturnedPosts(), 1)

    // Bài Nhặt được đã trao trả: người trả đồ là chủ bài
    const found = await makePost(owner, wallet.category, { type: 'found', status: 'returned' })
    await trade(found, { confirmedLost: true, confirmedFound: true })
    assert.equal(await refreshReturnCount(owner._id), 1)
    assert.equal((await api.delete(`/api/posts/${found._id}`)).status, 200)
    assert.equal(await refreshReturnCount(owner._id), 1)
    assert.equal(await deletedReturnedPosts(), 2)

    const outside = await makePost(owner, wallet.category, { type: 'found', status: 'returned' })
    assert.equal((await api.delete(`/api/posts/${outside._id}`)).status, 200)
    assert.equal(await refreshReturnCount(owner._id), 1)
    assert.equal(await deletedReturnedPosts(), 2)
  })

  test('xoá bài chưa trao trả không đổi số liệu trao trả', async () => {
    const post = await makePost(owner, wallet.category, { type: 'found', status: 'closed' })
    assert.equal((await api.delete(`/api/posts/${post._id}`)).status, 200)
    assert.equal(await deletedReturnedPosts(), 0)
    assert.equal((await User.findById(owner._id)).deletedPostReturns, 0)
  })

  test('hai yêu cầu xoá cùng lúc chỉ tính lượt trao trả một lần', async () => {
    const post = await makePost(owner, wallet.category, { type: 'found', status: 'returned' })
    await trade(post, { confirmedLost: true, confirmedFound: true })
    const results = await Promise.all([
      api.delete(`/api/posts/${post._id}`),
      api.delete(`/api/posts/${post._id}`),
    ])
    assert.ok(results.some((res) => res.status === 200))
    assert.equal(await deletedReturnedPosts(), 1)
    assert.equal((await User.findById(owner._id)).deletedPostReturns, 1)
  })


  test('số liệu cộng đồng lưu trong SystemConfig dạng chuỗi', async () => {
    const post = await makePost(owner, wallet.category, { type: 'found', status: 'returned' })
    await trade(post, { confirmedLost: true, confirmedFound: true })
    await api.delete(`/api/posts/${post._id}`)
    assert.equal((await SystemConfig.findOne({ key: DELETED_RETURNS_KEY })).value, '1')
  })
})
