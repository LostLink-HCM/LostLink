const assert = require('node:assert/strict')
const { beforeEach, describe, test } = require('node:test')

const {
  Alias,
  AttributeValue,
  Category,
  CategoryAttribute,
  CategoryMatchRelation,
  CategoryMatchRelationMember,
  MatchSuggestion,
  Notification,
  SystemConfig,
  UserBlock,
} = require('../../src/models')
const { runMatching } = require('../../src/services/matchingService')
const { resolveClassification } = require('../../src/services/postService')
const { createUser } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { BEN_THANH, DAY, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

let wallet
let loser
let finder

// Dời toạ độ về phía đông `meters` mét (đủ chính xác ở vài km)
const eastOf = (meters) => ({
  type: 'Point',
  coordinates: [
    BEN_THANH.lng + meters / (111320 * Math.cos((BEN_THANH.lat * Math.PI) / 180)),
    BEN_THANH.lat,
  ],
})

// Ví da có tiền mặt, CCCD; bài nhặt được ở cách 100 m, sau một ngày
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
  // Ví hiếm (1% bài) để cặp khớp đủ bằng chứng thành gợi ý mạnh
  await Category.updateOne({ _id: wallet.category._id }, { frequency: 0.01 })
  loser = await createUser({ username: 'nguoimat', email: 'mat@example.com' })
  finder = await createUser({ username: 'nguoinhat', email: 'nhat@example.com' })
})

describe('UC36 - Chạy thuật toán ghép cặp khi bài được duyệt', () => {
  test('bài đăng dùng alias được ghép theo ID giá trị chuẩn', async () => {
    await Alias.create([
      { category: wallet.category._id, term: 'bóp' },
      { category: wallet.category._id, term: 'da bò', attributeValue: wallet.leather._id },
    ])
    const classification = await resolveClassification({
      category: 'bóp',
      attributes: [{ attribute: String(wallet.material._id), value: 'da bò' }],
      contents: ['Tiền mặt', 'CCCD/CMND'],
    })
    const lost = await makePost(loser, classification.categoryId, {
      attributes: classification.attributes,
      contents: classification.contents,
    })
    const found = await foundWallet()

    await runMatching(lost._id)

    const match = await MatchSuggestion.findOne({ postLost: lost._id, postFound: found._id })
    assert.ok(match)
    const attribute = match.evidence.find((item) => item.key === 'attribute')
    assert.equal(attribute.s, 1)
    assert.equal(attribute.detail.value, 'Da')
  })

  test('gợi ý yếu được lưu nhưng không đẩy thông báo', async () => {
    await Category.updateOne({ _id: wallet.category._id }, { frequency: null })
    const lost = await lostWallet()
    const found = await foundWallet()

    await runMatching(found._id)
    const match = await MatchSuggestion.findOne({ postLost: lost._id })
    assert.ok(match.score >= 0.5 && match.score < 0.9, `score ${match.score}`)
    assert.equal(await Notification.countDocuments({ type: 'match' }), 0)
  })

  test('lọc cứng: quá xa, nhặt trước khi mất, khác thuộc tính loại trừ, bài của mình hoặc người đã chặn', async () => {
    await CategoryAttribute.updateOne({ _id: wallet.material._id }, { matchRole: 'exclude' })
    const lost = await lostWallet()
    await foundWallet({ locExact: eastOf(3000) })
    await foundWallet({ timeFrom: new Date(Date.now() - 5 * DAY) })
    await foundWallet({
      attributes: [{ attribute: wallet.material._id, attributeValue: wallet.plastic._id }],
    })
    await makePost(loser, wallet.category, { type: 'found', locExact: eastOf(50) })
    const blocker = await createUser({ username: 'nguoichan', email: 'chan@example.com' })
    await UserBlock.create({ blocker: blocker._id, blocked: loser._id })
    await makePost(blocker, wallet.category, { type: 'found', locExact: eastOf(50) })

    assert.deepEqual(await runMatching(lost._id), { created: 0 })
    assert.equal(await MatchSuggestion.countDocuments(), 0)
  })

  test('khác thuộc tính Tính điểm thì bị trừ điểm nhưng vẫn được chấm', async () => {
    const lost = await lostWallet()
    await foundWallet({
      attributes: [{ attribute: wallet.material._id, attributeValue: wallet.plastic._id }],
    })
    await runMatching(lost._id)
    const match = await MatchSuggestion.findOne()
    const attribute = match.evidence.find((item) => item.key === 'attribute')
    assert.ok(attribute.w < 0)
    assert.deepEqual(attribute.detail, { name: 'Chất liệu', value: 'Da', other: 'Nhựa' })
  })

  test('u bằng m bỏ qua thuộc tính loại trừ trước khi xét khác giá trị', async () => {
    await CategoryAttribute.updateOne(
      { _id: wallet.material._id },
      { matchRole: 'exclude', mProb: 0.5 }
    )
    await AttributeValue.updateOne({ _id: wallet.leather._id }, { frequency: 0.5 })
    const lost = await lostWallet()
    const found = await foundWallet({
      attributes: [{ attribute: wallet.material._id, attributeValue: wallet.plastic._id }],
    })

    await runMatching(lost._id)

    const match = await MatchSuggestion.findOne({ postLost: lost._id, postFound: found._id })
    assert.ok(match)
    assert.equal(
      match.evidence.some((item) => item.key === 'attribute'),
      false
    )
  })

  test('u lớn hơn m bỏ qua thuộc tính tính điểm kể cả khi hai bài khác giá trị', async () => {
    await CategoryAttribute.updateOne(
      { _id: wallet.material._id },
      { matchRole: 'score', mProb: 0.5 }
    )
    await AttributeValue.updateOne({ _id: wallet.leather._id }, { frequency: 0.6 })
    const lost = await lostWallet()
    const found = await foundWallet({
      attributes: [{ attribute: wallet.material._id, attributeValue: wallet.plastic._id }],
    })

    await runMatching(lost._id)

    const match = await MatchSuggestion.findOne({ postLost: lost._id, postFound: found._id })
    assert.ok(match)
    assert.equal(
      match.evidence.some((item) => item.key === 'attribute'),
      false
    )
  })

  test('u danh mục bằng m danh mục thì bỏ qua tiêu chí danh mục', async () => {
    await Category.updateOne({ _id: wallet.category._id }, { frequency: 0.95 })
    await SystemConfig.updateOne(
      { key: 'mCategory' },
      { $set: { value: '0.95' } },
      { upsert: true }
    )
    // Hạ ngưỡng lưu để kiểm tra bằng chứng còn lại sau khi bỏ tiêu chí danh mục.
    await SystemConfig.create({ key: 'weakThreshold', value: '1' })
    const lost = await lostWallet()
    const found = await foundWallet()

    await runMatching(lost._id)

    const match = await MatchSuggestion.findOne({ postLost: lost._id, postFound: found._id })
    assert.ok(match)
    assert.equal(
      match.evidence.some((item) => item.key === 'category'),
      false
    )
  })

  test('danh mục liên quan tra theo danh mục bài mất, được tính r lần trùng hẳn', async () => {
    const papers = await Category.create({ name: 'Giấy tờ', slug: 'giay-to' })
    const relation = await CategoryMatchRelation.create({
      sourceCategory: wallet.category._id,
      ratio: 0.6,
    })
    await CategoryMatchRelationMember.create({ relation: relation._id, category: papers._id })
    const lost = await lostWallet({ timeTo: new Date(Date.now() - DAY) })
    const found = await makePost(finder, papers, {
      type: 'found',
      title: 'Nhặt được CCCD',
      timeFrom: new Date(Date.now() - DAY),
    })

    await runMatching(found._id)
    const match = await MatchSuggestion.findOne({ postLost: lost._id, postFound: found._id })
    const category = match.evidence.find((item) => item.key === 'category')
    assert.equal(category.s, 0.6)
    assert.deepEqual(category.detail, { name: 'Giấy tờ', related: true })

    // Chiều ngược lại không có quan hệ: bài mất Giấy tờ không ghép với bài nhặt Ví
    const lostPaper = await makePost(loser, papers, { timeFrom: new Date(Date.now() - DAY) })
    const foundInWallet = await foundWallet({ locExact: lostPaper.locExact })
    await runMatching(lostPaper._id)
    assert.equal(
      await MatchSuggestion.countDocuments({
        postLost: lostPaper._id,
        postFound: foundInWallet._id,
      }),
      0
    )
  })

  test('ngưỡng lấy từ cấu hình hệ thống; gợi ý đã từ chối không được tạo lại', async () => {
    await SystemConfig.create({ key: 'weakThreshold', value: '99' })
    await SystemConfig.create({ key: 'strongThreshold', value: '99.5' })
    const lost = await lostWallet()
    const found = await foundWallet()
    await runMatching(found._id)
    assert.equal(await MatchSuggestion.countDocuments(), 0)

    await SystemConfig.deleteMany()
    await MatchSuggestion.create({
      postLost: lost._id,
      postFound: found._id,
      score: 0.7,
      state: 'rejected',
    })
    assert.deepEqual(await runMatching(found._id), { created: 0 })
    assert.equal((await MatchSuggestion.findOne()).state, 'rejected')
  })

  test('gợi ý hết hiệu lực vì bài được sửa sẽ có hiệu lực lại sau khi duyệt lại', async () => {
    const lost = await lostWallet()
    const found = await foundWallet()
    await MatchSuggestion.create({
      postLost: lost._id,
      postFound: found._id,
      score: 0.7,
      state: 'stale',
      confirmedLost: true,
    })
    assert.deepEqual(await runMatching(lost._id), { created: 1 })
    const match = await MatchSuggestion.findOne()
    assert.equal(match.state, 'pending')
    assert.equal(match.confirmedLost, false)
  })

  test('gợi ý đang chờ được chấm lại từ yếu lên mạnh thì báo cả hai bên một lần', async () => {
    const lost = await lostWallet()
    const found = await foundWallet()
    await MatchSuggestion.create({
      postLost: lost._id,
      postFound: found._id,
      score: 0.6,
      state: 'pending',
    })

    assert.deepEqual(await runMatching(found._id), { created: 0 })
    assert.ok((await MatchSuggestion.findOne()).score >= 0.9)
    assert.equal(await Notification.countDocuments({ type: 'match' }), 2)

    // Đã là gợi ý mạnh thì chấm lại không báo nữa
    await runMatching(found._id)
    assert.equal(await Notification.countDocuments({ type: 'match' }), 2)
  })

  test('người đã tắt nhóm Ghép cặp & liên hệ không nhận thông báo gợi ý', async () => {
    loser.notificationGroups.trade = false
    await loser.save()
    await lostWallet()
    const found = await foundWallet()
    await runMatching(found._id)
    const notes = await Notification.find({ type: 'match' }).lean()
    assert.deepEqual(
      notes.map((note) => String(note.user)),
      [finder.id]
    )
  })
})
