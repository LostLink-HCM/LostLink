const assert = require('node:assert/strict')
const { beforeEach, describe, test } = require('node:test')
const bcrypt = require('bcryptjs')

const { Category, Post, PostView, User } = require('../../src/models')
const { PASSWORD, loginAs, newClient } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')

useTestDb()

const HOUR = 60 * 60 * 1000
let wallet
let pet
let owner

const list = (query = '', client = newClient()) => client.get(`/api/posts${query}`)
const titles = (res) => res.body.data.items.map((item) => item.title)

// Tạo bài đăng; hoursAgo đặt thời điểm đăng (createdAt) lùi về quá khứ
const makePost = async ({ hoursAgo = 1, createdAt, ...fields } = {}) => {
  const post = await Post.create({
    owner: owner._id,
    type: 'lost',
    category: wallet._id,
    title: 'Bài đăng',
    timeFrom: new Date(Date.now() - 48 * HOUR),
    area: 'Quận 1',
    status: 'searching',
    ...fields,
  })
  const at = createdAt ?? new Date(Date.now() - hoursAgo * HOUR)
  await Post.collection.updateOne({ _id: post._id }, { $set: { createdAt: at } })
  return post
}

// useTestDb dọn dữ liệu sau mỗi test nên tạo lại danh mục và người đăng trước mỗi test
beforeEach(async () => {
  wallet = await Category.create({ name: 'Ví & tiền', slug: 'vi-tien' })
  pet = await Category.create({ name: 'Thú cưng', slug: 'thu-cung' })
  owner = await User.create({
    username: 'nguoidang',
    email: 'owner@example.com',
    passwordHash: await bcrypt.hash(PASSWORD, 4),
    emailVerifiedAt: new Date(),
  })
})

describe('UC01 - Xem danh sách tin mới', () => {
  test('đánh dấu bài đã mở xem; bài đổi trạng thái sau lần xem thì coi như chưa xem', async () => {
    const viewer = await User.create({
      username: 'nguoixem',
      email: 'viewer@example.com',
      passwordHash: await bcrypt.hash(PASSWORD, 4),
      emailVerifiedAt: new Date(),
    })
    const changedAt = (hoursAgo) => [
      { status: 'searching', changedAt: new Date(Date.now() - hoursAgo * HOUR) },
    ]
    const seen = await makePost({ title: 'Đã xem', statusHistory: changedAt(5) })
    const updated = await makePost({ title: 'Có cập nhật', statusHistory: changedAt(1) })
    await makePost({ title: 'Chưa xem', statusHistory: changedAt(5) })
    const viewedAt = new Date(Date.now() - 2 * HOUR)
    await PostView.create([
      { viewer: viewer._id, post: seen._id, viewedAt, countedAt: viewedAt },
      { viewer: viewer._id, post: updated._id, viewedAt, countedAt: viewedAt },
    ])
    const { client, accessToken } = await loginAs('viewer@example.com')

    const res = await client.get('/api/posts').set('Authorization', `Bearer ${accessToken}`)
    const seenOf = Object.fromEntries(
      res.body.data.items.map((item) => [item.title, item.viewer.seen])
    )

    assert.deepEqual(seenOf, { 'Đã xem': true, 'Có cập nhật': false, 'Chưa xem': false })
    // Guest không có trạng thái người xem
    assert.equal((await list()).body.data.items[0].viewer, undefined)
  })

  test('gửi token sai thì trả 401 để frontend làm mới phiên', async () => {
    const res = await newClient().get('/api/posts').set('Authorization', 'Bearer khong-hop-le')

    assert.equal(res.status, 401)
  })

})

describe('UC02 - Lọc và tìm kiếm bài đăng', () => {
  test('24 giờ qua và 30 ngày qua tính theo thời điểm mất/nhặt, không theo ngày đăng', async () => {
    const lostAgo = (hours) => new Date(Date.now() - hours * HOUR)
    await makePost({ title: 'Mất mười giờ trước', timeFrom: lostAgo(10) })
    // Khoảng mất bắt đầu từ hai ngày trước, kéo tới năm giờ trước: giao với 24 giờ qua
    await makePost({ title: 'Mất từ hai ngày trước', timeFrom: lostAgo(48), timeTo: lostAgo(5) })
    await makePost({ title: 'Mất hai mươi ngày trước', timeFrom: lostAgo(20 * 24) })
    // Mới đăng nhưng mất đã bốn mươi ngày
    await makePost({ title: 'Mất bốn mươi ngày trước', timeFrom: lostAgo(40 * 24), hoursAgo: 1 })

    assert.deepEqual(titles(await list('?range=24h')).sort(), [
      'Mất mười giờ trước',
      'Mất từ hai ngày trước',
    ])
    assert.equal((await list('?range=30d')).body.data.total, 3)
    assert.equal((await list('?range=all')).body.data.total, 4)
  })

  test('từ khóa có ký tự đặc biệt không làm lỗi truy vấn', async () => {
    await makePost({ title: 'Mất ví (màu đen)' })

    const res = await list('?q=' + encodeURIComponent('(màu .*'))

    assert.equal(res.status, 200)
    assert.equal(res.body.data.total, 0)
  })

  test('từ khóa chỉ có khoảng trắng thì bỏ qua, giữ nguyên danh sách', async () => {
    await makePost({ title: 'Bài A' })
    await makePost({ title: 'Bài B' })

    const res = await list('?q=%20%20')

    assert.equal(res.body.data.total, 2)
  })

  test('báo lỗi khi tham số lọc không hợp lệ', async () => {
    const cases = [
      ['?range=custom', 'range', 'Vui lòng chọn Từ ngày hoặc Đến ngày.'],
      [
        '?range=custom&from=2026-11-05&to=2026-11-01',
        'range',
        'Từ ngày phải trước hoặc bằng Đến ngày.',
      ],
      ['?range=custom&from=2026-02-30', 'from', 'Ngày không hợp lệ, định dạng đúng là YYYY-MM-DD.'],
      ['?range=custom&to=2999-01-01', 'to', 'Không chọn ngày trong tương lai.'],
      ['?type=sold', 'type', 'Loại tin không hợp lệ.'],
      ['?type=lost&type=found', 'type', 'Loại tin không hợp lệ.'],
      ['?area=Hà%20Nội', 'area', 'Khu vực không hợp lệ.'],
      ['?category=Ví%20%26%20tiền', 'category', 'Danh mục không hợp lệ.'],
      ['?limit=100', 'limit', 'Số bài mỗi trang từ 1 đến 50.'],
      ['?q=' + 'a'.repeat(101), 'q', 'Từ khóa tối đa 100 ký tự.'],
    ]
    for (const [query, field, message] of cases) {
      const res = await list(query)
      assert.equal(res.status, 422, query)
      assert.ok(
        res.body.details.some((d) => d.field === field && d.message === message),
        `${query} → ${JSON.stringify(res.body.details)}`
      )
    }
  })

  test('danh mục đang lọc bị xoá thì trả mã riêng để frontend xử lý', async () => {
    const res = await list('?category=khong-ton-tai')

    assert.equal(res.status, 422)
    assert.equal(res.body.code, 'CATEGORY_NOT_FOUND')
    assert.equal(res.body.message, 'Danh mục này không còn tồn tại.')
  })
})

describe('UC03 - Xem tin hot', () => {
  test('dùng chung bộ lọc với Trang chủ, chỉ xét bài đăng trong 7 ngày', async () => {
    await makePost({ title: 'Ví hot', viewCount: 1000 })
    await makePost({ title: 'Chó hot hơn', category: pet._id, viewCount: 5000 })
    await makePost({ title: 'Ví cũ rất hot', viewCount: 9000, hoursAgo: 10 * 24 })

    const res = await list('?sort=hot&category=vi-tien')

    assert.deepEqual(titles(res), ['Ví hot'])
  })
})
