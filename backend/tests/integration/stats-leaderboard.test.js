const assert = require('node:assert/strict')
const { beforeEach, test } = require('node:test')

const { Conversation, Review } = require('../../src/models')
const { getLeaderboard, quarterRange } = require('../../src/services/statsService')
const { createUser } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { DAY, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

let wallet
let users

const returnedAt = (date) => ({
  status: 'returned',
  statusHistory: [{ status: 'returned', changedAt: date }],
})

const returnLostItem = async (owner, helper, date) => {
  const post = await makePost(owner, wallet.category, returnedAt(date))
  const conversation = await Conversation.create({
    kind: 'trade',
    post: post._id,
    participants: [{ user: owner._id }, { user: helper._id }],
    confirmedLost: true,
    confirmedFound: true,
  })
  return { post, conversation }
}

const returnFoundItem = async (owner, date) => {
  const post = await makePost(owner, wallet.category, { type: 'found', ...returnedAt(date) })
  await Conversation.create({
    kind: 'trade',
    post: post._id,
    participants: [{ user: post.owner }, { user: users['dung.q7']._id }],
    confirmedLost: true,
    confirmedFound: true,
  })
  return post
}

beforeEach(async () => {
  wallet = await createWalletCategory()
  users = {}
  for (const name of ['an.q1', 'binh.q3', 'chi.q5', 'dung.q7']) {
    users[name] = await createUser({ username: name, email: `${name}@example.com` })
  }
})

test('xếp theo điểm uy tín kiếm được trong quý, bằng điểm thì cùng hạng', async () => {
  const now = Date.now()
  const { start } = quarterRange(now)
  const inQuarter = new Date(now - 1000)
  const { an, binh, chi, dung } = {
    an: users['an.q1'],
    binh: users['binh.q3'],
    chi: users['chi.q5'],
    dung: users['dung.q7'],
  }

  // an trả 2 món (bài Nhặt được của mình) và được đánh giá 5 sao: 2×10 + 3
  await returnFoundItem(an, inQuarter)
  const { conversation } = await returnLostItem(dung, an, inQuarter)
  await Review.create({
    conversation: conversation._id,
    reviewer: dung._id,
    reviewee: an._id,
    rating: 5,
  })
  // binh trả 2 món nhưng bị 1 sao: 2×10 − 3; chi trả 1 món và quý trước 1 món
  await returnFoundItem(binh, inQuarter)
  await returnFoundItem(binh, inQuarter)
  await Review.create({
    conversation: conversation._id,
    reviewer: an._id,
    reviewee: binh._id,
    rating: 1,
  })
  await returnFoundItem(chi, inQuarter)
  await returnFoundItem(chi, new Date(start.getTime() - DAY))
  await makePost(chi, wallet.category, { type: 'found', ...returnedAt(inQuarter) })
  // dung chỉ là người mất đồ nên không lên bảng

  const { leaders } = await getLeaderboard({ limit: 10 }, now)
  assert.deepEqual(
    leaders.map(({ rank, username, returned, points }) => ({ rank, username, returned, points })),
    [
      { rank: 1, username: 'an.q1', returned: 2, points: 23 },
      { rank: 2, username: 'binh.q3', returned: 2, points: 17 },
      { rank: 3, username: 'chi.q5', returned: 1, points: 10 },
    ]
  )
})
