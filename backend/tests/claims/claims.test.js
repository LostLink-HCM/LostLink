const assert = require('node:assert/strict')
const { afterEach, beforeEach, describe, mock, test } = require('node:test')

const {
  Claim,
  Conversation,
  Message,
  Post,
  User,
  VerificationAttempt,
} = require('../../src/models')
const emailService = require('../../src/services/emailService')
const { buildChallenge } = require('../../src/services/postService')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const sendContactReminder = mock.method(emailService, 'sendContactReminder', async () => {})
afterEach(() => sendContactReminder.mock.resetCalls())

let wallet
let claimant
let owner
let api
let ownerApi

beforeEach(async () => {
  wallet = await createWalletCategory()
  claimant = await createUser()
  owner = await createUser({ username: 'hoangnam', email: 'owner@example.com' })
  const me = await loginAs()
  api = authed(me.client, me.accessToken)
  const other = await loginAs('owner@example.com')
  ownerApi = authed(other.client, other.accessToken)
})

const QUESTION = { text: 'Ví màu gì?', options: ['Nâu', 'Đen', 'Đỏ'], correct: 0 }

// Bài Nhặt được có câu hỏi xác minh, đáp án đúng là "Nâu"
const foundWithQuestion = async (fields = {}) => {
  const post = await makePost(owner, wallet.category, {
    type: 'found',
    title: 'Nhặt được ví',
    ...fields,
  })
  const challenge = await buildChallenge(post._id, QUESTION).save()
  return { post, challenge }
}

const optionId = (challenge, text) =>
  String(challenge.options.find((option) => option.text === text)._id)

const expectError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body))
  assert.equal(res.body.code, code)
}

describe('UC37 - Nhận đồ từ bài đăng', () => {
  test('danh mục lưu trữ không chặn xác minh hoặc liên hệ từ bài cũ', async () => {
    const { post, challenge } = await foundWithQuestion()
    const lost = await makePost(owner, wallet.category)
    wallet.category.isActive = false
    await wallet.category.save()

    const state = await api.get(`/api/posts/${post.id}/claim`)
    assert.equal(state.status, 200)
    assert.equal(state.body.data.step, 'verify')
    const verified = await api.post(`/api/posts/${post.id}/claim/answer`, {
      optionId: optionId(challenge, 'Nâu'),
    })
    assert.equal(verified.status, 200, JSON.stringify(verified.body))
    assert.equal(verified.body.data.correct, true)
    const requested = await api.post(`/api/posts/${lost.id}/claim/request`, {
      message: 'Tôi đang giữ món đồ này',
    })
    assert.equal(requested.status, 201, JSON.stringify(requested.body))
    assert.equal(requested.body.data.status, 'pending')
  })



  test('bài không còn Đang tìm/Đã liên hệ thì không nhận đồ được', async () => {
    const returned = await makePost(owner, wallet.category, {
      status: 'returned',
      statusHistory: [{ status: 'returned', changedAt: new Date() }],
    })
    expectError(await api.get(`/api/posts/${returned._id}/claim`), 409, 'POST_NOT_CLAIMABLE')
    // Bài Đã đóng chỉ chủ bài xem được nên coi như không tồn tại
    const closed = await makePost(owner, wallet.category, { status: 'closed' })
    expectError(await api.get(`/api/posts/${closed._id}/claim`), 404, 'POST_NOT_FOUND')
  })

  test('bài chưa duyệt hoặc id sai không mở được luồng nhận đồ', async () => {
    const pending = await makePost(owner, wallet.category, { status: 'pending' })
    expectError(await api.get(`/api/posts/${pending._id}/claim`), 404, 'POST_NOT_FOUND')
    expectError(await api.get('/api/posts/abc/claim'), 404, 'POST_NOT_FOUND')
  })




  test('đã đóng hội thoại về bài này thì bấm lại sẽ mở lại hội thoại', async () => {
    const post = await makePost(owner, wallet.category, { status: 'searching' })
    const conversation = await Conversation.create({
      kind: 'trade',
      post: post._id,
      participants: [{ user: owner._id }, { user: claimant._id, closedAt: new Date() }],
    })
    const res = await api.get(`/api/posts/${post._id}/claim`)
    assert.equal(res.body.data.step, 'chat')
    const reopened = await Conversation.findById(conversation._id).lean()
    assert.equal(reopened.participants[1].closedAt, null)
    assert.equal(reopened.events.at(-1).type, 'reopened')
    assert.equal((await Post.findById(post._id)).status, 'contacted')
  })
})

describe('UC38 - Trả lời câu hỏi xác minh', () => {

  test('trả lời sai: không mở hội thoại, bài giữ nguyên, không trả lời lại được', async () => {
    const { post, challenge } = await foundWithQuestion()
    const res = await api.post(`/api/posts/${post._id}/claim/answer`, {
      optionId: optionId(challenge, 'Đỏ'),
    })
    assert.deepEqual(res.body.data, { correct: false })
    assert.equal(await Conversation.countDocuments(), 0)
    assert.equal((await Post.findById(post._id)).status, 'searching')

    const again = await api.post(`/api/posts/${post._id}/claim/answer`, {
      optionId: optionId(challenge, 'Nâu'),
    })
    expectError(again, 409, 'ALREADY_ANSWERED')
    assert.equal(await VerificationAttempt.countDocuments(), 1)
  })

  test('phương án không thuộc câu hỏi thì báo lỗi và không tính lượt', async () => {
    const { post } = await foundWithQuestion()
    const res = await api.post(`/api/posts/${post._id}/claim/answer`, {
      optionId: String(post._id),
    })
    assert.equal(res.status, 422)
    assert.equal(await VerificationAttempt.countDocuments(), 0)
    const injected = await api.post(`/api/posts/${post._id}/claim/answer`, {
      optionId: { $ne: null },
    })
    assert.equal(injected.status, 422)
  })


  test('người nhặt vừa hoạt động hoặc tắt nhận email thì không gửi email', async () => {
    const { post, challenge } = await foundWithQuestion()
    await User.updateOne({ _id: owner._id }, { lastActiveAt: new Date() })
    await api.post(`/api/posts/${post._id}/claim/answer`, { optionId: optionId(challenge, 'Nâu') })

    const second = await foundWithQuestion({ title: 'Nhặt được ví khác' })
    await User.updateOne({ _id: owner._id }, { lastActiveAt: null, emailOptIn: false })
    await api.post(`/api/posts/${second.post._id}/claim/answer`, {
      optionId: optionId(second.challenge, 'Nâu'),
    })
    assert.equal(sendContactReminder.mock.callCount(), 0)
  })
})

describe('UC40 - Duyệt yêu cầu liên hệ', () => {
  const sendRequest = async (post = null) => {
    const target = post ?? (await makePost(owner, wallet.category))
    const res = await api.post(`/api/posts/${target._id}/claim/request`, {
      message: 'Mình đang giữ chiếc ví này',
    })
    return { post: target, claimId: res.body.data.id }
  }


  test('bài đã đóng: người gửi yêu cầu không mở được trang chi tiết, chủ bài vẫn mở được', async () => {
    const { post } = await sendRequest()
    await Post.updateOne({ _id: post._id }, { status: 'closed' })
    const [outgoing] = (await api.get('/api/claims')).body.data.items
    assert.equal(outgoing.post.detailAvailable, false)
    const [incoming] = (await ownerApi.get('/api/claims')).body.data.items
    assert.equal(incoming.post.detailAvailable, true)
  })



  test('bài đã đóng thì yêu cầu không còn hiệu lực', async () => {
    const { post, claimId } = await sendRequest()
    await Post.updateOne({ _id: post._id }, { status: 'closed' })
    expectError(await ownerApi.post(`/api/claims/${claimId}/accept`), 409, 'CLAIM_EXPIRED')
    assert.equal((await Claim.findById(claimId)).status, 'expired')
  })

  test('người khác không duyệt được yêu cầu', async () => {
    const { claimId } = await sendRequest()
    expectError(await api.post(`/api/claims/${claimId}/accept`), 404, 'CLAIM_NOT_FOUND')
    expectError(await api.post('/api/claims/abc/decline'), 404, 'CLAIM_NOT_FOUND')
  })

  test('đồng ý đồng thời hai lần chỉ mở một hội thoại', async () => {
    const { claimId } = await sendRequest()
    const results = await Promise.all([
      ownerApi.post(`/api/claims/${claimId}/accept`),
      ownerApi.post(`/api/claims/${claimId}/accept`),
    ])
    assert.deepEqual(results.map((res) => res.status).sort(), [200, 409])
    assert.equal(await Conversation.countDocuments(), 1)
    assert.equal(await Message.countDocuments(), 1)
  })
})
