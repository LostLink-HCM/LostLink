const assert = require('node:assert/strict')
const { performance } = require('node:perf_hooks')
const { beforeEach, describe, test } = require('node:test')

const { Post } = require('../../src/models')
const imageService = require('../../src/services/imageService')
const vietmapService = require('../../src/services/vietmapService')
const { todayVn } = require('../../src/utils/vnTime')
const { createUser, loginAs, newClient } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { authed, createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const SECOND = 1000
const DAY = 24 * 60 * 60 * 1000
const BEN_THANH = { lat: 10.7725, lng: 106.698 }
const eastOf = (meters) => ({
  type: 'Point',
  coordinates: [
    BEN_THANH.lng + meters / (111320 * Math.cos((BEN_THANH.lat * Math.PI) / 180)),
    BEN_THANH.lat,
  ],
})

let wallet
let owner

beforeEach(async () => {
  wallet = await createWalletCategory()
  owner = await createUser({ username: 'nf10owner', email: 'nf10owner@example.com' })
})

const measured = (request, operation) => {
  const startedAt = performance.now()
  return request.then((response) => ({
    operation,
    response,
    elapsed: performance.now() - startedAt,
  }))
}

const newPostPayload = (index) => ({
  type: 'lost',
  category: wallet.category.slug,
  title: `Bài lưu đồng thời NFR-10 ${index}`,
  description: 'Mô tả bài đăng dùng để kiểm tra hiệu năng khi có nhiều người dùng.',
  date: todayVn(Date.now() - DAY),
  dayPart: 'morning',
  location: {
    mode: 'gps',
    area: 'Quận 1',
    placeName: 'Chợ Bến Thành, Quận 1',
    point: BEN_THANH,
  },
})

describe('NFR-10 - tải đồng thời, phân trang và chỉ mục địa lý', () => {
  test('30 client đồng thời tải, lọc, tìm kiếm và lưu bài trong ngưỡng NFR-09', async (t) => {
    const recordCount = 90
    for (let index = 0; index < recordCount; index += 1) {
      const suffix = String(index).padStart(3, '0')
      await makePost(owner, wallet.category, {
        title: index === 17 ? `Bài kiểm tra nf10needle${suffix}` : `Bài dữ liệu NFR-10 ${suffix}`,
        type: index % 4 === 0 ? 'found' : 'lost',
        area: index % 5 === 0 ? 'Quận 3' : 'Quận 1',
      })
    }

    t.mock.method(vietmapService, 'ensureInHcm', async () => {})
    t.mock.method(imageService, 'uploadPostImages', async () => [])

    const writers = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        createUser({
          username: `nf10writer${index}`,
          email: `nf10writer${index}@example.com`,
        })
      )
    )
    const sessions = await Promise.all(writers.map((writer) => loginAs(writer.email)))
    const writeApis = sessions.map((session) => authed(session.client, session.accessToken))

    const reads = Array.from({ length: 20 }, (_, index) => {
      const client = newClient()
      const query =
        index % 3 === 0
          ? { limit: 12, page: 1 }
          : index % 3 === 1
            ? { type: 'lost', category: wallet.category.slug, area: 'Quận 1', limit: 12 }
            : { q: 'nf10needle017', limit: 12 }
      return measured(client.get('/api/posts').query(query), 'read')
    })
    const writes = writeApis.map((api, index) =>
      measured(api.postForm('/api/posts', newPostPayload(index), []), 'write')
    )

    const results = await Promise.all([...reads, ...writes])
    assert.equal(results.length, 30)
    for (const { response, operation } of results) {
      assert.equal(response.status, operation === 'read' ? 200 : 201, JSON.stringify(response.body))
    }

    const readTimes = results.filter((result) => result.operation === 'read')
    const writeTimes = results.filter((result) => result.operation === 'write')
    assert.ok(
      readTimes.every((result) => result.elapsed < 2 * SECOND),
      `A read request exceeded 2s: ${JSON.stringify(readTimes.map(({ elapsed }) => elapsed))}`
    )
    assert.ok(
      writeTimes.every((result) => result.elapsed < 3 * SECOND),
      `A post save exceeded 3s: ${JSON.stringify(writeTimes.map(({ elapsed }) => elapsed))}`
    )
  })

  test('phân trang trả các bài riêng biệt và hasMore đúng', async () => {
    for (let index = 0; index < 25; index += 1) {
      await makePost(owner, wallet.category, { title: `Bài phân trang NFR-10 ${index}` })
    }

    const client = newClient()
    const [first, second, third] = await Promise.all([
      client.get('/api/posts').query({ page: 1, limit: 10 }),
      client.get('/api/posts').query({ page: 2, limit: 10 }),
      client.get('/api/posts').query({ page: 3, limit: 10 }),
    ])
    const ids = [
      ...first.body.data.items.map((item) => item.id),
      ...second.body.data.items.map((item) => item.id),
      ...third.body.data.items.map((item) => item.id),
    ]

    assert.equal(first.status, 200)
    assert.equal(second.status, 200)
    assert.equal(third.status, 200)
    assert.equal(first.body.data.total, 25)
    assert.equal(first.body.data.hasMore, true)
    assert.equal(second.body.data.hasMore, true)
    assert.equal(third.body.data.hasMore, false)
    assert.equal(new Set(ids).size, 25)
  })

  test('có chỉ mục 2dsphere và truy vấn địa lý trả bài gần vị trí', async () => {
    const near = await makePost(owner, wallet.category, {
      title: 'Bài địa lý gần',
      locExact: eastOf(100),
    })
    await makePost(owner, wallet.category, {
      title: 'Bài địa lý xa',
      locExact: eastOf(1500),
    })

    const indexes = await Post.collection.indexes()
    assert.ok(indexes.some((index) => index.key.locExact === '2dsphere'))

    const nearby = await Post.find({
      locExact: {
        $near: {
          $geometry: { type: 'Point', coordinates: [BEN_THANH.lng, BEN_THANH.lat] },
          $maxDistance: 500,
        },
      },
    }).lean()
    assert.deepEqual(
      nearby.map((post) => String(post._id)),
      [String(near._id)]
    )
  })
})
