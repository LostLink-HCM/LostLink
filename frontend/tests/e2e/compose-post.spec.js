import { createAccount, expect, loginThroughUi, test } from '../helpers/auth.js'

const next = (page) => page.getByRole('button', { name: 'Tiếp tục' }).click()

test.describe('UC U05 - Đăng bài', () => {

  test('đổi qua lại giữa ngày và buổi trong ngày không làm mất lựa chọn trước', async ({
    page,
    api,
  }) => {
    const account = await createAccount(api)
    await page.goto('/posts/new')
    await loginThroughUi(page, account)

    await page.getByRole('button', { name: 'Tôi bị mất đồ' }).click()
    await page
      .getByRole('group', { name: 'Danh mục' })
      .getByRole('button', { name: 'Khác' })
      .click()
    await next(page)
    await page.getByLabel('Tiêu đề').fill('Mất ô màu đen')
    await next(page)

    const presets = page.getByRole('group', { name: 'Mốc thời gian gần đúng' })
    const evening = page.getByRole('button', { name: /^Buổi tối/ })
    const afternoon = page.getByRole('button', { name: /^Buổi chiều/ })

    // Chọn buổi trước rồi chọn mốc chỉ có ngày: buổi vẫn giữ
    await evening.click()
    await presets.getByRole('button', { name: 'Hôm kia', exact: true }).click()
    await expect(evening).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText(/Hôm kia, buổi tối/)).toBeVisible()

    // Đổi ngày bằng tay: buổi vẫn giữ
    await page.getByLabel('Ngày mất đồ').fill('2026-01-15')
    await expect(evening).toHaveAttribute('aria-pressed', 'true')

    // Đổi buổi thì chuyển sang mốc tương ứng thay vì mất mốc
    await presets.getByRole('button', { name: 'Sáng hôm qua', exact: true }).click()
    await afternoon.click()
    await expect(afternoon).toHaveAttribute('aria-pressed', 'true')
    await expect(
      presets.getByRole('button', { name: 'Chiều hôm qua', exact: true })
    ).toHaveAttribute('aria-pressed', 'true')
  })

})

test.describe('UC U05 - Đăng bài: không chọn được thời điểm chưa tới', () => {
  test.use({ timezoneId: 'Asia/Ho_Chi_Minh' })

  test('5:30 sáng thì chưa chọn được Sáng nay, Tối nay hay buổi chưa tới của hôm nay', async ({
    page,
    api,
  }) => {
    const account = await createAccount(api)
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
      new Date()
    )
    await page.clock.install({ time: new Date(`${today}T05:30:00+07:00`) })

    await page.goto('/posts/new')
    await loginThroughUi(page, account)
    await page.getByRole('button', { name: 'Tôi bị mất đồ' }).click()
    await page
      .getByRole('group', { name: 'Danh mục' })
      .getByRole('button', { name: 'Khác' })
      .click()
    await next(page)
    await page.getByLabel('Tiêu đề').fill('Mất ô màu đen')
    await next(page)

    const presets = page.getByRole('group', { name: 'Mốc thời gian gần đúng' })
    for (const label of ['Sáng nay', 'Chiều nay', 'Tối nay']) {
      await expect(presets.getByRole('button', { name: label, exact: true })).toBeDisabled()
    }
    await expect(presets.getByRole('button', { name: 'Tối hôm qua', exact: true })).toBeEnabled()

    // 5:30 sáng "Vừa mới đây" là Ban đêm của hôm qua
    const night = page.getByRole('button', { name: /^Ban đêm/ })
    await presets.getByRole('button', { name: 'Vừa mới đây', exact: true }).click()
    await expect(night).toHaveAttribute('aria-pressed', 'true')

    // Sang hôm nay: Ban đêm (22:00) chưa tới nên bị bỏ chọn và khoá
    await page.getByLabel('Ngày mất đồ').fill(today)
    await expect(night).toHaveAttribute('aria-pressed', 'false')
    await expect(night).toBeDisabled()
    await expect(page.getByRole('button', { name: /^Buổi sáng/ })).toBeDisabled()
  })
})
