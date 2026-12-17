const assert = require('node:assert/strict')
const { beforeEach, describe, test } = require('node:test')

const { Category, MatchSuggestion, Notification, Post, UserBlock } = require('../../src/models')
const { runMatching } = require('../../src/services/matchingService')
const { createUser, loginAs, newClient } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { BEN_THANH, DAY, authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

let wallet
let loser
let finder
let loserApi
let finderApi

const eastOf = (meters) => ({
  type: 'Point',
  coordinates: [
    BEN_THANH.lng + meters / (111320 * Math.cos((BEN_THANH.lat * Math.PI) / 180)),
    BEN_THANH.lat,
  ],
})

const lostWallet = (fields = {}) =>
  makePost(loser, wallet.category, {
    title: 'Mất ví da',
    timeFrom: new Date(Date.now() - 2 * DAY),
    attributes: [{ attribute: wallet.material._id, attributeValue: wallet.leather._id }],
    contents: ['Tiền mặt', 'CCCD/CMND'],
    ...fields,
  })

const foundWallet = (fields = {}) =>
  makePost(finder, wallet.category, {
    type: 'found',
    title: 'Nhặt được ví da',
    timeFrom: new Date(Date.now() - DAY),
    locExact: eastOf(100),
    attributes: [{ attribute: wallet.material._id, attributeValue: wallet.leather._id }],
    contents: ['Tiền mặt', 'CCCD/CMND'],
    ...fields,
  })

beforeEach(async () => {
  wallet = await createWalletCategory()
  await Category.updateOne({ _id: wallet.category._id }, { frequency: 0.01 })
  loser = await createUser({ username: 'nguoimat', email: 'mat@example.com' })
  finder = await createUser({ username: 'nguoinhat', email: 'nhat@example.com' })
  const [loserSession, finderSession] = await Promise.all([
    loginAs('mat@example.com'),
    loginAs('nhat@example.com'),
  ])
  loserApi = authed(loserSession.client, loserSession.accessToken)
  finderApi = authed(finderSession.client, finderSession.accessToken)
})

test('Moderator duyệt bài nhặt: tạo gợi ý mạnh và báo cả hai bên', async () => {
  const lost = await lostWallet()
  const found = await foundWallet({ status: 'pending' })
  await createUser({ username: 'kiemduyet', email: 'mod@example.com', role: 'moderator' })
  const mod = await loginAs('mod@example.com')

  const res = await authed(mod.client, mod.accessToken).post(
    `/api/moderator/posts/${found.id}/approve`
  )
  assert.equal(res.status, 200)

  const match = await MatchSuggestion.findOne({ postLost: lost._id, postFound: found._id })
  assert.ok(match.score >= 0.9, `score ${match.score}`)
  assert.equal(match.state, 'pending')
  assert.deepEqual(
    match.evidence.map((item) => item.key),
    ['category', 'time', 'location', 'attribute', 'contents']
  )
  assert.deepEqual(match.evidence.find((item) => item.key === 'location').detail, { within: 200 })
  assert.deepEqual(match.evidence.find((item) => item.key === 'contents').detail, {
    sharedCount: 2,
  })

  const notes = await Notification.find({ type: 'match' }).lean()
  assert.deepEqual(notes.map((note) => String(note.user)).sort(), [loser.id, finder.id].sort())
  assert.equal(notes.find((note) => String(note.user) === loser.id).preview, 'Nhặt được ví da')
})

describe('UC36 - Xem và phản hồi gợi ý ghép cặp qua API', () => {
  let lost
  let found
  let match

  beforeEach(async () => {
    lost = await lostWallet()
    found = await foundWallet()
    await runMatching(found._id)
    match = await MatchSuggestion.findOne()
  })

  test('danh sách gợi ý theo từng bài của tôi, kèm bài đối ứng và lý do', async () => {
    const res = await loserApi.get('/api/matches')
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.data.thresholds, { strong: 0.9, possible: 0.5 })
    const [group] = res.body.data.groups
    assert.equal(group.post.id, lost.id)
    assert.equal(group.items.length, 1)
    const [item] = group.items
    assert.equal(item.id, match.id)
    assert.equal(item.strong, true)
    assert.equal(item.confirmed, false)
    assert.equal(item.post.id, found.id)
    assert.equal(item.post.slug, found.slug)
    assert.equal(item.post.locExact, undefined)
    assert.ok(item.evidence.some((evidence) => evidence.key === 'location'))
    assert.deepEqual(group.post.traits, [{ name: 'Chất liệu', value: 'Da' }])
    assert.deepEqual(item.post.traits, [{ name: 'Chất liệu', value: 'Da' }])
    assert.equal(item.post.contents, undefined)
  })

  test('lý do gợi ý không lộ tên đồ bên trong và khoảng cách chính xác, kể cả gợi ý lưu kiểu cũ', async () => {
    const evidenceOf = async () =>
      (await loserApi.get('/api/matches')).body.data.groups[0].items[0].evidence
    const detailOf = (evidence, key) => evidence.find((item) => item.key === key).detail

    let evidence = await evidenceOf()
    assert.deepEqual(detailOf(evidence, 'location'), { within: 200 })
    assert.deepEqual(detailOf(evidence, 'contents'), { sharedCount: 2 })

    await MatchSuggestion.updateOne(
      { _id: match._id },
      {
        $set: {
          'evidence.$[loc].detail': { distance: 437 },
          'evidence.$[con].detail': { shared: ['Tiền mặt', 'CCCD/CMND'] },
        },
      },
      { arrayFilters: [{ 'loc.key': 'location' }, { 'con.key': 'contents' }] }
    )
    evidence = await evidenceOf()
    assert.deepEqual(detailOf(evidence, 'location'), { within: 500 })
    assert.deepEqual(detailOf(evidence, 'contents'), { sharedCount: 2 })
  })

  test('bài đối ứng bị ẩn hoặc chủ bài bị chặn thì gợi ý không hiện', async () => {
    await Post.updateOne({ _id: found._id }, { isHidden: true })
    assert.equal((await loserApi.get('/api/matches')).body.data.groups[0].items.length, 0)

    await Post.updateOne({ _id: found._id }, { isHidden: false })
    await UserBlock.create({ blocker: loser._id, blocked: finder._id })
    assert.equal((await loserApi.get('/api/matches')).body.data.groups[0].items.length, 0)
  })

  test('hai bên xác nhận cùng lúc thì gợi ý thành Cả hai đã xác nhận', async () => {
    const results = await Promise.all([
      loserApi.post(`/api/matches/${match.id}/confirm`),
      finderApi.post(`/api/matches/${match.id}/confirm`),
    ])
    assert.deepEqual(
      results.map((res) => res.status),
      [200, 200]
    )
    const saved = await MatchSuggestion.findById(match.id)
    assert.equal(saved.confirmedLost, true)
    assert.equal(saved.confirmedFound, true)
    assert.equal(saved.state, 'confirmed_both')
  })

  test('đã chặn nhau thì không xác nhận hay từ chối được; bài của mình đã đóng thì hết hiệu lực', async () => {
    await UserBlock.create({ blocker: loser._id, blocked: finder._id })
    assert.equal((await finderApi.post(`/api/matches/${match.id}/confirm`)).status, 404)
    assert.equal((await finderApi.post(`/api/matches/${match.id}/reject`)).status, 404)
    assert.equal((await loserApi.post(`/api/matches/${match.id}/confirm`)).status, 404)

    await UserBlock.deleteMany()
    await Post.updateOne({ _id: lost._id }, { status: 'closed' })
    const res = await loserApi.post(`/api/matches/${match.id}/confirm`)
    assert.equal(res.status, 409)
    assert.equal(res.body.code, 'MATCH_STALE')
  })

  test('bài đối ứng không còn Đang tìm hoặc Đã liên hệ thì gợi ý hết hiệu lực', async () => {
    await Post.updateOne({ _id: found._id }, { status: 'closed' })
    const res = await loserApi.post(`/api/matches/${match.id}/confirm`)
    assert.equal(res.status, 409)
    assert.equal(res.body.code, 'MATCH_STALE')
    assert.equal(res.body.message, 'Manh mối này không còn hiệu lực.')
    assert.equal((await MatchSuggestion.findById(match.id)).state, 'stale')
  })

  test('số gợi ý chưa phản hồi giảm khi mình xác nhận, từ chối hoặc bài đối ứng bị ẩn', async () => {
    const count = async (api) => (await api.get('/api/matches/count')).body.data.pending
    assert.equal(await count(loserApi), 1)
    assert.equal(await count(finderApi), 1)

    await loserApi.post(`/api/matches/${match.id}/confirm`)
    assert.equal(await count(loserApi), 0)
    assert.equal(await count(finderApi), 1)

    await Post.updateOne({ _id: lost._id }, { isHidden: true })
    assert.equal(await count(finderApi), 0)

    await Post.updateOne({ _id: lost._id }, { isHidden: false })
    await finderApi.post(`/api/matches/${match.id}/reject`)
    assert.equal(await count(finderApi), 0)
    assert.equal((await newClient().get('/api/matches/count')).status, 401)
  })

  test('gợi ý của người khác hoặc id sai định dạng báo không tồn tại, Guest cần đăng nhập', async () => {
    await createUser({ username: 'nguoila', email: 'la@example.com' })
    const stranger = await loginAs('la@example.com')
    const strangerApi = authed(stranger.client, stranger.accessToken)
    assert.equal((await strangerApi.post(`/api/matches/${match.id}/confirm`)).status, 404)
    assert.equal((await strangerApi.post('/api/matches/abc/reject')).status, 404)
    assert.equal((await strangerApi.get('/api/matches')).body.data.groups.length, 0)

    assert.equal((await newClient().get('/api/matches')).status, 401)
  })
})
