import { createAccount, expect, loginThroughUi, test } from '../helpers/auth.js'
import { bearer, createPost, tokenOf } from '../helpers/posts.js'

// Thích, lưu, theo dõi, bình luận, thông báo. Mỗi test tự tạo tài khoản và bài qua API

test.beforeEach(async ({ page }) => {
  // Chặn ảnh và bản đồ ngoài máy chạy test để không phụ thuộc mạng
  await page.route('**/*', (route) => {
    const request = route.request()
    const { hostname } = new URL(request.url())
    const external = hostname !== 'localhost' && hostname !== '127.0.0.1'
    return external && request.resourceType() !== 'document' ? route.abort() : route.fallback()
  })
})

// Tạo bài của người khác, đăng nhập người xem rồi mở bài
async function openOthersPost(page, api, title) {
  const owner = await createAccount(api)
  const ownerToken = await tokenOf(api, owner)
  const post = await createPost(api, ownerToken, { title })
  const viewer = await createAccount(api)

  await page.goto('/login')
  await loginThroughUi(page, viewer)
  await expect(page).toHaveURL(/\/$/)
  await page.goto(`/mat-do/${post.slug}`)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  return { owner, ownerToken, viewer, post }
}

test.describe('UC31, UC32, UC34 - Thích, lưu, theo dõi bài', () => {
  test('thích, lưu, theo dõi được lưu trên server, tải lại trang vẫn giữ', async ({
    page,
    api,
  }) => {
    const title = 'Mất ví da nâu ở công viên Tao Đàn'
    await openOthersPost(page, api, title)
    await expect(page.getByRole('button', { name: /người đã thích/ })).toHaveCount(0)
    await page.getByRole('button', { name: /Thích/ }).first().click()
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.getByText('Đã lưu bài.')).toBeVisible()
    await page.getByRole('button', { name: 'Theo dõi', exact: true }).click()
    await expect(page.getByText('Đã theo dõi bài đăng.')).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('button', { name: 'Đã lưu', exact: true, pressed: true })
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Đang theo dõi', pressed: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /Bỏ thích|Đã thích/ }).first()).toBeVisible()
  })
})

test.describe('Người đã thích bài', () => {
  test('chủ bài bấm số tim để xem ai đã thích, người khác chỉ thấy con số', async ({
    page,
    api,
  }) => {
    const title = 'Mất ví da đen ở công viên Lê Văn Tám'
    const owner = await createAccount(api)
    const ownerToken = await tokenOf(api, owner)
    const post = await createPost(api, ownerToken, { title })
    const fan = await createAccount(api)
    const blocked = await createAccount(api)
    for (const account of [fan, blocked]) {
      const liked = await api.put(`posts/${post.id}/like`, {
        headers: bearer(await tokenOf(api, account)),
      })
      expect(liked.status()).toBe(200)
    }
    const block = await api.put(`users/${blocked.username}/block`, { headers: bearer(ownerToken) })
    expect(block.status()).toBe(200)

    await page.goto('/login')
    await loginThroughUi(page, owner)
    await expect(page).toHaveURL(/\/$/)
    await page.goto(`/mat-do/${post.slug}`)
    await page.getByRole('button', { name: 'Xem 2 người đã thích' }).click()
    const dialog = page.getByRole('dialog', { name: '2 người đã thích' })
    await expect(dialog.getByRole('link', { name: fan.username })).toBeVisible()
    await expect(dialog.getByRole('link', { name: blocked.username })).toHaveCount(0)
    await expect(dialog.getByText('và 1 người khác')).toBeVisible()
    await dialog.getByRole('link', { name: fan.username }).click()
    await expect(page).toHaveURL(new RegExp(`/users/${fan.username}$`))
  })
})

test.describe('UC33 - Bài đã lưu', () => {
  test('bài đã lưu hiện ở mục Đã lưu trong menu tài khoản, bỏ lưu thì mất khỏi danh sách', async ({
    page,
    api,
  }) => {
    const title = 'Mất ví vải xanh ở nhà sách Nguyễn Văn Cừ'
    await openOthersPost(page, api, title)
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.getByText('Đã lưu bài.')).toBeVisible()

    await page.getByRole('button', { name: 'Menu tài khoản' }).click()
    await page.getByRole('menuitem', { name: 'Đã lưu' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Đã lưu' })).toBeVisible()
    await expect(page.getByRole('article').filter({ hasText: title })).toBeVisible()

    await page.getByRole('button', { name: `Bỏ lưu bài ${title}` }).click()
    await expect(page.getByText('Bạn chưa lưu bài nào')).toBeVisible()
  })
})

test.describe('UC28, UC29, UC30 - Bình luận', () => {
  test('gửi, sửa (có nhãn đã sửa) và xoá bình luận của mình; gửi nhanh bị chặn', async ({
    page,
    api,
  }) => {
    await openOthersPost(page, api, 'Mất ví da đen ở bến xe Miền Đông')
    const comments = page.getByRole('region', { name: /Bình luận/ })
    const box = page.getByLabel('Viết bình luận')

    await box.fill('Mình thấy ví này ở quầy bảo vệ')
    await page.getByRole('button', { name: 'Gửi bình luận' }).click()
    await expect(comments.getByText('Mình thấy ví này ở quầy bảo vệ')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Bình luận · 1' })).toBeVisible()

    // Gửi tiếp ngay thì bị chặn 15 giây, nội dung vẫn giữ
    await box.fill('Bình luận thứ hai')
    await page.getByRole('button', { name: 'Gửi bình luận' }).click()
    await expect(
      page.getByText('Vui lòng chờ 15 giây trước khi gửi bình luận tiếp theo.')
    ).toBeVisible()
    await expect(box).toHaveValue('Bình luận thứ hai')

    await comments.getByRole('button', { name: 'Sửa' }).click()
    await page.getByLabel('Sửa bình luận').fill('Mình thấy ví ở quầy bảo vệ tầng 1')
    await comments.getByRole('button', { name: 'Lưu' }).click()
    await expect(comments.getByText('Mình thấy ví ở quầy bảo vệ tầng 1')).toBeVisible()
    await expect(comments.getByText(/đã sửa/)).toBeVisible()

    await page.reload()
    await expect(comments.getByText('Mình thấy ví ở quầy bảo vệ tầng 1')).toBeVisible()
    await comments.getByRole('button', { name: 'Xoá' }).click()
    await comments.getByRole('button', { name: 'Xoá' }).click()
    await expect(comments.getByText('Chưa có bình luận nào.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Bình luận · 0' })).toBeVisible()
  })
})

test.describe('UC47 - Trung tâm thông báo', () => {})

test.describe('UC46, UC48 - Thiết lập thông báo và cảnh báo khu vực', () => {
  async function signIn(page, api) {
    const account = await createAccount(api)
    const token = await tokenOf(api, account)
    await page.goto('/login')
    await loginThroughUi(page, account)
    await page.waitForURL((url) => !url.pathname.startsWith('/login'))
    return token
  }

  test('thay đổi kênh và loại thông báo được lưu ngay', async ({ page, api }) => {
    const token = await signIn(page, api)
    await page.goto('/settings/notifications')
    const email = page.getByRole('switch', { name: 'Nhận email' })
    await expect(email).toHaveAttribute('aria-checked', 'true')
    const emailSaved = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/notifications/settings') &&
        response.request().method() === 'PATCH'
    )
    await email.click()
    expect((await emailSaved).status()).toBe(200)
    await expect(email).toHaveAttribute('aria-checked', 'false')
    const post = page.getByRole('switch', { name: 'Bài đăng' })
    const groupSaved = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/notifications/settings') &&
        response.request().method() === 'PATCH'
    )
    await post.click()
    expect((await groupSaved).status()).toBe(200)
    await expect(post).toHaveAttribute('aria-checked', 'false')
    const saved = await api.get('notifications/settings', { headers: bearer(token) })
    expect((await saved.json()).data).toEqual({
      email: false,
      push: true,
      groups: { post: false, trade: true, system: true },
    })
    await page.reload()
    await expect(email).toHaveAttribute('aria-checked', 'false')
    await expect(post).toHaveAttribute('aria-checked', 'false')
  })
})
