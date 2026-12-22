import { createAccount, expect, latestMail, loginThroughUi, test } from '../helpers/auth.js'

const accountMenu = (page) => page.getByRole('button', { name: 'Menu tài khoản' })

test.describe('UC10, UC11 - Quên và đặt lại mật khẩu', () => {
  test('nhận liên kết qua email, đặt mật khẩu mới rồi đăng nhập bằng mật khẩu mới', async ({
    page,
    api,
  }) => {
    const account = await createAccount(api)
    const newPassword = 'NewSecret@456'

    await page.goto('/login')
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).click()
    // Đợi sang hẳn trang mới rồi mới điền, tránh điền nhầm vào ô email của trang Đăng nhập
    await expect(page.getByRole('heading', { name: 'Quên mật khẩu' })).toBeVisible()
    await page.getByLabel('EMAIL', { exact: true }).fill(account.email)
    await page.getByRole('button', { name: 'Gửi liên kết đặt lại' }).click()
    await expect(
      page.getByText('liên kết đặt lại mật khẩu đã được gửi tới email này')
    ).toBeVisible()

    const { resetUrl } = await latestMail(account.email, 'reset')
    await page.goto(resetUrl)
    await page.getByLabel('MẬT KHẨU MỚI').fill(newPassword)
    await page.getByLabel('NHẬP LẠI MẬT KHẨU').fill('Khac@12345')
    await page.getByRole('button', { name: 'Lưu mật khẩu mới' }).click()
    await expect(page.getByText('Mật khẩu nhập lại không khớp.')).toBeVisible()

    await page.getByLabel('NHẬP LẠI MẬT KHẨU').fill(newPassword)
    await page.getByRole('button', { name: 'Lưu mật khẩu mới' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await expect(
      page.getByText('Đặt mật khẩu mới thành công. Vui lòng đăng nhập lại.')
    ).toBeVisible()

    await loginThroughUi(page, { email: account.email, password: account.password })
    await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible()
    await loginThroughUi(page, { email: account.email, password: newPassword })
    await expect(accountMenu(page)).toBeVisible()
  })

  test('tự làm mới access token sau 401 rồi gửi lại request ban đầu', async ({ page, api }) => {
    const account = await createAccount(api)
    let unreadAttempts = 0
    let successfulRefreshes = 0
    const unreadStatuses = []

    await page.route('**/api/notifications/unread-count', async (route) => {
      unreadAttempts += 1
      if (unreadAttempts === 1) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Vui lòng đăng nhập.' }),
        })
        return
      }
      await route.continue()
    })
    page.on('response', (response) => {
      const url = new URL(response.url())
      if (url.pathname.endsWith('/api/auth/refresh') && response.status() === 200) {
        successfulRefreshes += 1
      }
      if (url.pathname.endsWith('/api/notifications/unread-count')) {
        unreadStatuses.push(response.status())
      }
    })

    await page.goto('/login')
    await loginThroughUi(page, { email: account.email, password: account.password })
    await expect(accountMenu(page)).toBeVisible()
    await expect.poll(() => unreadAttempts).toBeGreaterThanOrEqual(2)
    await expect.poll(() => successfulRefreshes).toBe(1)
    await expect.poll(() => unreadStatuses).toContain(401)
    await expect.poll(() => unreadStatuses).toContain(200)
  })
})
