const assert = require('node:assert/strict')
const { describe, test } = require('node:test')
const request = require('supertest')

const { User } = require('../../src/models')
const { app } = require('../helpers/auth')
const { useTestDb } = require('../helpers/db')
const { createWalletCategory, makePost } = require('../helpers/posts')

useTestDb()

const DAY = 24 * 60 * 60 * 1000
const BASE = 'http://localhost:8080'

describe('Sitemap cho máy tìm kiếm', () => {
  test('liệt kê trang cố định và bài công khai, bỏ bài chưa duyệt, bị ẩn hoặc đã đóng', async () => {
    const owner = await User.create({
      username: 'sitemap_owner',
      email: 'sitemap_owner@example.com',
      emailVerifiedAt: new Date(),
    })
    const { category } = await createWalletCategory()

    // Mã bài sinh tuần tự nên tạo lần lượt, không tạo song song
    const create = async (list) => {
      const posts = []
      for (const fields of list) posts.push(await makePost(owner, category, fields))
      return posts
    }
    const listed = await create([
      { title: 'Mất ví da màu nâu' },
      { title: 'Nhặt được chìa khoá', type: 'found' },
      {
        title: 'Đã trao trả điện thoại',
        status: 'returned',
        statusHistory: [{ status: 'returned', changedAt: new Date(Date.now() - DAY) }],
      },
    ])
    const unlisted = await create([
      { title: 'Bài chờ duyệt', status: 'pending' },
      { title: 'Bài bị ẩn', isHidden: true },
      { title: 'Bài đã đóng', status: 'closed' },
      {
        title: 'Trao trả lâu rồi',
        status: 'returned',
        statusHistory: [{ status: 'returned', changedAt: new Date(Date.now() - 30 * DAY) }],
      },
    ])

    const res = await request(app).get('/api/sitemap.xml').expect(200)

    assert.match(res.headers['content-type'], /application\/xml/)
    assert.match(res.text, /^<\?xml version="1.0" encoding="UTF-8"\?>/)
    for (const path of ['/', '/trending', '/leaderboard']) {
      assert.ok(res.text.includes(`<loc>${BASE}${path}</loc>`), path)
    }
    const typePath = { lost: 'mat-do', found: 'nhat-duoc' }
    for (const post of listed) {
      assert.ok(res.text.includes(`<loc>${BASE}/${typePath[post.type]}/${post.slug}</loc>`))
    }
    for (const post of unlisted) {
      assert.ok(!res.text.includes(`/${post.slug}</loc>`), post.title)
    }
  })
})
