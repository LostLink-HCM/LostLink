const assert = require('node:assert/strict')
const { afterEach, describe, test, mock } = require('node:test')

const {
  AttributeValue,
  Category,
  Claim,
  MatchSuggestion,
  Notification,
  Report,
  SystemConfig,
} = require('../../src/models')
const emailService = require('../../src/services/emailService')
const { answerQuestion } = require('../../src/services/claimService')
const { remindInactiveOwners } = require('../../src/services/contactReminderService')
const { runMatching } = require('../../src/services/matchingService')
const { remindOverdueReports } = require('../../src/services/reportOverdueService')
const { recalculateFrequencies } = require('../../src/services/categoryFrequencyService')
const { buildChallenge } = require('../../src/services/postService')
const { createUser } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { BEN_THANH, DAY, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const sendContactReminder = mock.method(emailService, 'sendContactReminder', async () => {})
afterEach(() => sendContactReminder.mock.resetCalls())

const HOUR = 60 * 60 * 1000
const AT_BEN_THANH = {
  type: 'Point',
  coordinates: [BEN_THANH.lng, BEN_THANH.lat],
}

const setSetting = (key, value) =>
  SystemConfig.updateOne({ key }, { $set: { value: String(value) } }, { upsert: true })

const eastOf = (meters) => ({
  type: 'Point',
  coordinates: [
    BEN_THANH.lng + meters / (111320 * Math.cos((BEN_THANH.lat * Math.PI) / 180)),
    BEN_THANH.lat,
  ],
})

const createMatchPair = async ({ lostFields = {}, foundFields = {} } = {}) => {
  const { category } = await createWalletCategory()
  const loser = await createUser({ username: 'nf13_loser', email: 'nf13-loser@example.com' })
  const finder = await createUser({ username: 'nf13_finder', email: 'nf13-finder@example.com' })
  const lost = await makePost(loser, category, { ...lostFields })
  const found = await makePost(finder, category, {
    type: 'found',
    locExact: AT_BEN_THANH,
    ...foundFields,
  })
  return { category, lost, found }
}

describe('NFR-13 - cấu hình Admin được áp dụng khi chạy runtime', () => {
  test('reportDays quyết định thời điểm tạo thông báo quá hạn cho Moderator', async () => {
    const moderator = await createUser({
      username: 'nf13_mod',
      email: 'nf13-mod@example.com',
      role: 'moderator',
    })
    const owner = await createUser({ username: 'nf13_owner', email: 'nf13-owner@example.com' })
    const firstReporter = await createUser({
      username: 'nf13_reporter1',
      email: 'nf13-reporter1@example.com',
    })
    const secondReporter = await createUser({
      username: 'nf13_reporter2',
      email: 'nf13-reporter2@example.com',
    })
    const { category } = await createWalletCategory()
    const post = await makePost(owner, category)
    const now = new Date('2026-12-22T12:00:00.000Z')
    const createdAt = new Date(now.getTime() - 6 * DAY)
    const reports = await Report.create([
      {
        reporter: firstReporter._id,
        targetType: 'post',
        targetPost: post._id,
        targetUser: owner._id,
        reason: 'spam',
        status: 'pending',
      },
      {
        reporter: secondReporter._id,
        targetType: 'post',
        targetPost: post._id,
        targetUser: owner._id,
        reason: 'false_info',
        status: 'reviewing',
      },
    ])
    await Report.collection.updateMany(
      { _id: { $in: reports.map((report) => report._id) } },
      { $set: { createdAt } }
    )

    await setSetting('reportDays', 7)
    assert.equal(await remindOverdueReports(now), 0)
    assert.equal(await Notification.countDocuments({ type: 'report_overdue' }), 0)

    await setSetting('reportDays', 5)
    assert.equal(await remindOverdueReports(now), 1)
    const notification = await Notification.findOne({
      type: 'report_overdue',
      user: moderator._id,
      refType: 'Post',
      refId: post._id,
    }).lean()
    assert.ok(notification)
    assert.match(notification.preview, /2 report/)
  })

  test('contactHours đặt hạn nhắc từ lúc trả lời đúng và trì hoãn nhắc đến hạn đó', async () => {
    const { category } = await createWalletCategory()
    const owner = await createUser({
      username: 'nf13_claim_owner',
      email: 'nf13-claim-owner@example.com',
      lastActiveAt: new Date(Date.now() - 30 * 60 * 1000),
    })
    const claimant = await createUser({
      username: 'nf13_claimant',
      email: 'nf13-claimant@example.com',
    })
    const post = await makePost(owner, category, { type: 'found' })
    const challenge = await buildChallenge(post._id, {
      text: 'Màu của ví là gì?',
      options: ['Nâu', 'Đen'],
      correct: 0,
    }).save()

    await setSetting('contactHours', 2)
    const result = await answerQuestion(post._id, challenge.options[0]._id, claimant)
    assert.equal(result.correct, true)

    const claim = await Claim.findById(result.claimId).lean()
    assert.equal(claim.contactReminderDueAt.getTime() - claim.respondedAt.getTime(), 2 * HOUR)

    assert.equal(await remindInactiveOwners(new Date(claim.contactReminderDueAt.getTime() - 1)), 0)
    assert.equal(sendContactReminder.mock.callCount(), 0)

    assert.equal(await remindInactiveOwners(claim.contactReminderDueAt), 1)
    assert.equal(sendContactReminder.mock.callCount(), 1)
    assert.equal(sendContactReminder.mock.calls[0].arguments[0].reminderHours, 2)
  })

  test('ghép cặp đọc trọng số mới từ database khi tính lại điểm', async () => {
    const { lost, found } = await createMatchPair({
      lostFields: { timeFrom: new Date(Date.now() - 2 * DAY) },
      foundFields: {
        timeFrom: new Date(Date.now() - DAY),
        locExact: eastOf(100),
      },
    })
    await setSetting('weakThreshold', 1)
    await setSetting('strongThreshold', 99)
    await setSetting('mTime', 0.6)
    await setSetting('priorOdds', 200)

    await runMatching(lost._id)
    const initial = await MatchSuggestion.findOne({
      postLost: lost._id,
      postFound: found._id,
    }).lean()
    assert.ok(initial)
    const initialTimeWeight = initial.evidence.find((item) => item.key === 'time').w

    await setSetting('mTime', 0.9)
    await setSetting('priorOdds', 20)
    await runMatching(lost._id)
    const recalculated = await MatchSuggestion.findOne({
      postLost: lost._id,
      postFound: found._id,
    }).lean()

    assert.notEqual(recalculated.evidence.find((item) => item.key === 'time').w, initialTimeWeight)
    assert.notEqual(recalculated.score, initial.score)
  })

  test('timeTolerance mới cho phép cặp trước đây bị loại vì nhặt trước khi mất', async () => {
    const now = Date.now()
    const { lost, found } = await createMatchPair({
      lostFields: { timeFrom: new Date(now - 10 * DAY) },
      foundFields: { timeFrom: new Date(now - 12 * DAY) },
    })
    await setSetting('weakThreshold', 1)
    await setSetting('timeTolerance', 1)

    await runMatching(lost._id)
    assert.equal(await MatchSuggestion.countDocuments({ postLost: lost._id }), 0)

    await setSetting('timeTolerance', 3)
    await runMatching(lost._id)
    assert.equal(
      await MatchSuggestion.countDocuments({ postLost: lost._id, postFound: found._id }),
      1
    )
  })

  test('sMin mới mở rộng cửa sổ thời gian ghép cặp', async () => {
    const now = Date.now()
    const { lost, found } = await createMatchPair({
      lostFields: { timeFrom: new Date(now - 22 * DAY) },
      foundFields: { timeFrom: new Date(now - 2 * DAY) },
    })
    await setSetting('weakThreshold', 1)
    await setSetting('sMin', 0.05)

    await runMatching(lost._id)
    assert.equal(await MatchSuggestion.countDocuments({ postLost: lost._id }), 0)

    await setSetting('sMin', 0.01)
    await runMatching(lost._id)
    assert.equal(
      await MatchSuggestion.countDocuments({ postLost: lost._id, postFound: found._id }),
      1
    )
  })

  test('bán kính cấu hình của danh mục quyết định việc đưa cặp vào ghép', async () => {
    const { category, lost, found } = await createMatchPair({
      lostFields: { timeFrom: new Date(Date.now() - DAY) },
      foundFields: {
        timeFrom: new Date(Date.now() - DAY),
        locExact: eastOf(600),
      },
    })
    await setSetting('weakThreshold', 1)
    await Category.updateOne({ _id: category._id }, { $set: { matchRadius: 400, diffusion: 0 } })

    await runMatching(lost._id)
    assert.equal(await MatchSuggestion.countDocuments({ postLost: lost._id }), 0)

    await Category.updateOne({ _id: category._id }, { $set: { matchRadius: 1000 } })
    await runMatching(lost._id)
    assert.equal(
      await MatchSuggestion.countDocuments({ postLost: lost._id, postFound: found._id }),
      1
    )
  })

  test('uFloor trong database được áp dụng khi tính lại tần suất thuộc tính', async () => {
    const owner = await createUser({
      username: 'nf13_frequency',
      email: 'nf13-frequency@example.com',
    })
    const { category, material, leather, plastic } = await createWalletCategory()
    const otherValues = await AttributeValue.create(
      Array.from({ length: 8 }, (_, index) => ({
        attribute: material._id,
        value: `Giá trị ${index + 1}`,
      }))
    )
    await makePost(owner, category, {
      attributes: [{ attribute: material._id, attributeValue: leather._id }],
    })

    await setSetting('uFloor', 0.1)
    await recalculateFrequencies()

    const [rareValue, anotherRareValue] = await AttributeValue.find({
      _id: { $in: [plastic._id, otherValues[0]._id] },
    })
      .sort({ _id: 1 })
      .lean()
    assert.equal(rareValue.frequency, 0.1)
    assert.equal(anotherRareValue.frequency, 0.1)
  })
})
