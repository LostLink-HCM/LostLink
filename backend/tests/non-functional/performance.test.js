const assert = require('node:assert/strict')
const { performance } = require('node:perf_hooks')
const { beforeEach, describe, test } = require('node:test')

const { Category, CategoryAttribute, MatchSuggestion } = require('../../src/models')
const imageService = require('../../src/services/imageService')
const vietmapService = require('../../src/services/vietmapService')
const { todayVn } = require('../../src/utils/vnTime')
const { createUser, loginAs } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const SECOND = 1000
const DAY = 24 * 60 * 60 * 1000
const BEN_THANH = { lat: 10.7725, lng: 106.698 }

let wallet
let owner
let finder
let ownerApi
let moderator
let moderatorApi

beforeEach(async () => {
  wallet = await createWalletCategory()
  owner = await createUser({ username: 'nf09owner', email: 'nf09owner@example.com' })
  finder = await createUser({ username: 'nf09finder', email: 'nf09finder@example.com' })
  moderator = await createUser({
    username: 'nf09moderator',
    email: 'nf09moderator@example.com',
    role: 'moderator',
  })

  const ownerSession = await loginAs(owner.email)
  const moderatorSession = await loginAs(moderator.email)
  ownerApi = authed(ownerSession.client, ownerSession.accessToken)
  moderatorApi = authed(moderatorSession.client, moderatorSession.accessToken)
})

const eastOf = (meters) => ({
  type: 'Point',
  coordinates: [
    BEN_THANH.lng + meters / (111320 * Math.cos((BEN_THANH.lat * Math.PI) / 180)),
    BEN_THANH.lat,
  ],
})

const assertWithin = (elapsed, limit, operation) => {
  assert.ok(
    elapsed < limit,
    `${operation} took ${(elapsed / SECOND).toFixed(2)}s; expected under ${limit / SECOND}s`
  )
}

const timed = async (request, limit, operation, expectedStatus = 200) => {
  const startedAt = performance.now()
  const response = await request
  const elapsed = performance.now() - startedAt

  assert.equal(response.status, expectedStatus, JSON.stringify(response.body))
  assertWithin(elapsed, limit, operation)
  return response
}

describe('NFR-09 - hiệu năng', () => {
  test('tải danh sách, lọc và tìm kiếm bài đăng trong 2 giây', async () => {
    const recordCount = 80
    for (let index = 0; index < recordCount; index += 1) {
      const suffix = String(index).padStart(3, '0')
      await makePost(owner, wallet.category, {
        title:
          index === 37 ? `Bài kiểm tra perfneedle${suffix}` : `Bài kiểm tra hiệu năng ${suffix}`,
        type: index % 4 === 0 ? 'found' : 'lost',
        area: index % 5 === 0 ? 'Quận 3' : 'Quận 1',
      })
    }

    // Làm nóng kết nối trước khi đo, để phép đo tập trung vào các request API.
    await timed(ownerApi.get('/api/posts').query({ limit: 1 }), 2 * SECOND, 'warm-up')

    const listing = await timed(
      ownerApi.get('/api/posts').query({ limit: 50 }),
      2 * SECOND,
      'loading the post list'
    )
    assert.equal(listing.body.data.total, recordCount)

    const filtered = await timed(
      ownerApi.get('/api/posts').query({
        type: 'lost',
        category: wallet.category.slug,
        area: 'Quận 1',
        limit: 50,
      }),
      2 * SECOND,
      'filtering posts'
    )
    assert.ok(filtered.body.data.total > 0)
    assert.ok(filtered.body.data.total < recordCount)

    const searched = await timed(
      ownerApi.get('/api/posts').query({ q: 'perfneedle037', limit: 50 }),
      2 * SECOND,
      'searching posts'
    )
    assert.equal(searched.body.data.total, 1)
  })

  test('lưu bài đăng không kèm ảnh trong 3 giây', async (t) => {
    t.mock.method(vietmapService, 'ensureInHcm', async () => {})
    t.mock.method(imageService, 'uploadPostImages', async () => [])

    const post = {
      type: 'lost',
      category: wallet.category.slug,
      title: 'Bài kiểm tra thời gian lưu không ảnh',
      description: 'Nội dung kiểm tra tốc độ lưu bài đăng.',
      date: todayVn(Date.now() - DAY),
      dayPart: 'morning',
      location: {
        mode: 'gps',
        area: 'Quận 1',
        placeName: 'Chợ Bến Thành, Quận 1',
        point: BEN_THANH,
      },
    }

    const response = await timed(
      ownerApi.postForm('/api/posts', post, []),
      3 * SECOND,
      'saving a post without images',
      201
    )
    assert.ok(response.body.data.id)
  })

  test('tạo gợi ý ghép cặp trong vòng một phút sau khi duyệt bài', async () => {
    await Category.updateOne({ _id: wallet.category._id }, { frequency: 0.01 })
    const { category, material, leather } = wallet
    await CategoryAttribute.updateOne({ _id: material._id }, { matchRole: 'score' })

    await makePost(owner, category, {
      title: 'Ví da bị mất cần ghép cặp',
      type: 'lost',
      status: 'searching',
      timeFrom: new Date(Date.now() - 2 * DAY),
      attributes: [{ attribute: material._id, attributeValue: leather._id }],
      contents: ['Tiền mặt', 'CCCD/CMND'],
    })

    const pendingFoundPost = await makePost(finder, category, {
      title: 'Ví da nhặt được chờ duyệt',
      type: 'found',
      status: 'pending',
      timeFrom: new Date(Date.now() - DAY),
      locExact: eastOf(100),
      attributes: [{ attribute: material._id, attributeValue: leather._id }],
      contents: ['Tiền mặt', 'CCCD/CMND'],
    })

    const approval = await timed(
      moderatorApi.post(`/api/moderator/posts/${pendingFoundPost.id}/approve`),
      60 * SECOND,
      'approving a post and generating its matching suggestion'
    )
    assert.equal(approval.body.data.status, 'searching')
    assert.ok(await MatchSuggestion.exists({ postFound: pendingFoundPost._id }))
  })
})
