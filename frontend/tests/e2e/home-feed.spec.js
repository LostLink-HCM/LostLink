import { createAccount, expect, loginThroughUi, test } from '../helpers/auth.js'

const feed = (page) => page.getByRole('region', { name: 'Danh sách bài đăng' })
const cards = (page) => feed(page).getByRole('article')
const cardTitles = (page) => cards(page).getByRole('heading', { level: 3 }).allTextContents()
const filters = (page) => page.getByRole('complementary', { name: 'Bộ lọc bài đăng' })
const categoryStrip = (page) => page.getByRole('group', { name: 'Lọc theo danh mục' })

const PAGE_SIZE = 12

test.beforeEach(async ({ page }) => {
  // Chặn mọi ảnh không đến từ máy chạy test (Wikimedia, Cloudinary...) để test không phụ thuộc
  // mạng ngoài, đổi nguồn ảnh cũng không phải sửa test
  await page.route('**/*', (route) => {
    const request = route.request()
    const { hostname } = new URL(request.url())
    const external = hostname !== 'localhost' && hostname !== '127.0.0.1'
    return request.resourceType() === 'image' && external ? route.abort() : route.fallback()
  })
})

test.describe('UC01 - Xem danh sách tin mới', () => {
  test('mở bài rồi quay lại: giữ danh sách và vị trí cuộn, không tải lại, bài vừa mở hiện Đã xem', async ({
    page,
    api,
  }) => {
    const account = await createAccount(api)
    await page.goto('/login')
    await loginThroughUi(page, account)
    await expect(cards(page)).toHaveCount(PAGE_SIZE)

    const titles = await cardTitles(page)
    // Chọn bài thứ năm để trang phải cuộn xuống mới thấy
    const title = titles[4]
    const card = cards(page).filter({ hasText: title })
    await card.scrollIntoViewIfNeeded()
    await expect(card.getByText('Đã xem')).toHaveCount(0)
    const scrollY = await page.evaluate(() => window.scrollY)
    expect(scrollY).toBeGreaterThan(0)

    let feedRequests = 0
    page.on('request', (request) => {
      if (/\/api\/posts\?/.test(request.url())) feedRequests += 1
    })
    await card.getByRole('link', { name: title }).click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await page.goBack()

    await expect(card.getByText('Đã xem')).toBeVisible()
    await expect(cards(page)).toHaveCount(PAGE_SIZE)
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)
    expect(feedRequests).toBe(0)
  })

  test('đang cuộn giữa danh sách bấm logo thì về đầu trang và tải lại danh sách', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(cards(page)).toHaveCount(PAGE_SIZE)
    // Cuộn tới bài thứ năm, chưa chạm cuối danh sách để không tự tải trang sau
    await cards(page).nth(4).scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

    const reloaded = page.waitForRequest(/\/api\/posts\?/)
    await page.getByRole('link', { name: 'LostLink - Trang chủ' }).click()
    await reloaded

    await expect(cards(page)).toHaveCount(PAGE_SIZE)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })
})

test.describe('UC02 - Lọc và tìm kiếm bài đăng', () => {
  test('danh mục đang lọc bị xoá thì báo và gợi ý xem tất cả danh mục', async ({ page }) => {
    // Giả lập Admin vừa xoá danh mục Thú cưng trong lúc người dùng đang lọc theo nó
    await page.route(/\/api\/posts\?.*category=thu-cung/, (route) =>
      route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          message: 'Danh mục này không còn tồn tại.',
          code: 'CATEGORY_NOT_FOUND',
        }),
      })
    )

    await page.goto('/')
    const panel = filters(page)
    await categoryStrip(page).getByRole('button', { name: 'Thú cưng' }).click()
    await expect(panel.getByRole('button', { name: 'Bỏ lọc Thú cưng' })).toBeVisible()

    await expect(feed(page).getByText('Danh mục này không còn tồn tại.')).toBeVisible()
    await feed(page).getByRole('button', { name: 'Xem tất cả danh mục' }).click()

    await expect(cards(page)).toHaveCount(12)
    await expect(categoryStrip(page).getByRole('button', { name: 'Tất cả' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(panel.getByRole('button', { name: /^Bỏ lọc/ })).toHaveCount(0)
  })
})
