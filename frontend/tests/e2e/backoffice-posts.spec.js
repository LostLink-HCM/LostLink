import { createAccount, expect, loginThroughUi, test } from '../helpers/auth.js'
import { bearer, createPost, tokenOf } from '../helpers/posts.js'
import { WEB_PORT } from '../setup/ports.js'

const MANAGERS = [
  { role: 'moderator', path: '/moderator', email: 'mod@lostlink.vn', password: 'Mod@1234' },
  { role: 'admin', path: '/admin/posts', email: 'admin@lostlink.vn', password: 'Admin@123' },
]
const CORS = {
  'Access-Control-Allow-Origin': `http://localhost:${WEB_PORT}`,
  'Access-Control-Allow-Credentials': 'true',
}
const table = (page) => page.getByRole('table', { name: 'Danh sách bài đăng của cộng đồng' })
const rowOf = (page, title) => table(page).getByRole('row').filter({ hasText: title })
const searchFor = async (page, title) => {
  await page.getByRole('searchbox', { name: 'Tìm kiếm' }).fill(title)
  await expect(rowOf(page, title)).toBeVisible()
}
const openWorkspace = async (page, manager) => {
  await page.goto(manager.path)
  await loginThroughUi(page, manager)
  await expect(table(page)).toBeVisible()
}
const preparePost = async (api, label, { approve = false } = {}) => {
  const account = await createAccount(api)
  const token = await tokenOf(api, account)
  const title = `${label} ${account.username}`
  const post = await createPost(api, token, { title, approve })
  return { ...post, title, author: account.username }
}

test('người dùng thường không được truy cập trang quản lý bài đăng của moderator và admin', async ({
  page,
  api,
}) => {
  const account = await createAccount(api)
  await page.goto(MANAGERS[0].path)
  await loginThroughUi(page, account)
  await expect(page.getByRole('heading', { name: 'Bạn không có quyền truy cập' })).toBeVisible()
  await expect(table(page)).toHaveCount(0)
  await page.goto(MANAGERS[1].path)
  await expect(page.getByRole('heading', { name: 'Bạn không có quyền truy cập' })).toBeVisible()
  await expect(table(page)).toHaveCount(0)
})

// Hai trang dùng chung workspace. Mỗi kịch bản đều chạy với cả hai tài khoản và dữ liệu riêng.
for (const manager of MANAGERS) {
  test.describe(`Quản lý tất cả bài đăng - ${manager.role}`, () => {
    test('tiêu đề mở trang chi tiết trong tab mới, kể cả bài đang chờ duyệt', async ({
      page,
      api,
    }) => {
      const post = await preparePost(api, 'Bài chờ duyệt xem chi tiết')
      await openWorkspace(page, manager)
      await searchFor(page, post.title)

      // Dòng có người đăng, trạng thái dạng thẻ, nút ẩn bị khóa kèm lý do
      const row = rowOf(page, post.title)
      await expect(row.getByText(post.author, { exact: true })).toBeVisible()
      await expect(row.getByText('Chờ xét duyệt', { exact: true })).toBeVisible()
      const hideButton = row.getByRole('button', { name: 'Ẩn bài đăng', exact: true })
      await expect(hideButton).toBeDisabled()
      await expect(hideButton).toHaveAccessibleDescription(
        'Bài chưa được duyệt nên chưa hiện công khai, chưa cần ẩn'
      )

      const detailPromise = page.waitForEvent('popup')
      await rowOf(page, post.title).getByRole('link', { name: post.title, exact: true }).click()
      const detail = await detailPromise
      await expect(detail).toHaveURL(
        new RegExp(`/${post.type === 'lost' ? 'mat-do' : 'nhat-duoc'}/${post.slug}$`)
      )
      await expect(detail.getByRole('heading', { level: 1, name: post.title })).toBeVisible()
      await expect(detail.getByRole('region', { name: 'Thao tác kiểm duyệt' })).toBeVisible()
      await detail.close()

      // Bấm chỗ trống trên hàng cũng mở bài; bấm vào cột thao tác (kể cả nút bị khóa) thì không
      const popups = []
      page.on('popup', (popup) => popups.push(popup))
      await hideButton.click({ force: true })
      await row.locator('[data-row-actions]').click({ position: { x: 4, y: 4 } })
      const fromRowPromise = page.waitForEvent('popup')
      await row.getByRole('cell').nth(2).click()
      const fromRow = await fromRowPromise
      await expect(fromRow).toHaveURL(detail.url())
      expect(popups).toHaveLength(1)
      await fromRow.close()
    })

    test('tìm kiếm, lọc trạng thái và Đã ẩn, danh mục, loại tin, khu vực; báo rỗng và đặt lại', async ({
      page,
      api,
    }) => {
      const account = await createAccount(api)
      const ownerToken = await tokenOf(api, account)
      const prefix = `Lọc quản lý ${account.username}`
      await createPost(api, ownerToken, { title: `${prefix} mất ví`, approve: true })
      const foundTitle = `${prefix} nhặt ví`
      const found = await createPost(api, ownerToken, {
        title: foundTitle,
        type: 'found',
        approve: false,
      })
      const managerToken = await tokenOf(api, manager)
      const hidden = await api.patch(`backoffice/posts/${found.id}/visibility`, {
        headers: bearer(managerToken),
        data: { isHidden: true, reason: 'Cần kiểm tra' },
      })
      expect(hidden.status()).toBe(200)

      await openWorkspace(page, manager)
      const filters = page.getByRole('region', { name: 'Bộ lọc bài đăng' })
      await filters.getByRole('searchbox', { name: 'Tìm kiếm' }).fill(prefix)
      await expect(table(page).getByRole('row')).toHaveCount(3)
      await filters.getByRole('combobox', { name: 'Trạng thái' }).selectOption('hidden')
      await filters.getByRole('combobox', { name: 'Danh mục' }).selectOption('vi-tien')
      await filters.getByRole('combobox', { name: 'Loại bài đăng' }).selectOption('found')
      await filters.getByRole('combobox', { name: 'Khu vực' }).selectOption('Quận 1')
      await expect(table(page).getByRole('row')).toHaveCount(2)
      await expect(rowOf(page, foundTitle).getByText('Đã ẩn', { exact: true })).toBeVisible()
      await filters.getByRole('combobox', { name: 'Trạng thái' }).selectOption('pending')
      await expect(rowOf(page, foundTitle)).toBeVisible()

      await filters.getByRole('searchbox', { name: 'Tìm kiếm' }).fill(`${prefix} không tồn tại`)
      await expect(page.getByText('Không tìm thấy bài đăng phù hợp', { exact: true })).toBeVisible()
      await filters.getByRole('textbox', { name: 'Từ ngày', exact: true }).fill('12/11/2026')
      await filters.getByRole('textbox', { name: 'Đến ngày', exact: true }).fill('10/11/2026')
      await expect(page.getByText('Khoảng thời gian chưa hợp lệ', { exact: true })).toBeVisible()

      await filters.getByRole('button', { name: 'Đặt lại bộ lọc', exact: true }).click()
      await expect(filters.getByRole('searchbox', { name: 'Tìm kiếm' })).toHaveValue('')
      for (const label of ['Trạng thái', 'Danh mục', 'Loại bài đăng', 'Khu vực']) {
        await expect(filters.getByRole('combobox', { name: label })).toHaveValue('')
      }
      await expect(filters.getByRole('textbox', { name: 'Từ ngày', exact: true })).toHaveValue('')
      await expect(filters.getByRole('textbox', { name: 'Đến ngày', exact: true })).toHaveValue('')
      await expect(table(page).getByRole('row').nth(1)).toBeVisible()
    })

    test('cập nhật sang Đã từ chối bắt buộc lý do, lưu trạng thái và lịch sử sau khi tải lại', async ({
      page,
      api,
    }) => {
      const post = await preparePost(api, 'Ví cập nhật trạng thái')
      await openWorkspace(page, manager)
      await searchFor(page, post.title)
      await rowOf(page, post.title)
        .getByRole('button', { name: 'Cập nhật trạng thái bài đăng' })
        .click()
      const edit = page.getByRole('dialog', { name: 'Cập nhật trạng thái', exact: true })
      await expect(edit.getByRole('button', { name: 'Cập nhật', exact: true })).toBeDisabled()
      await edit.getByRole('radio', { name: 'Đã từ chối', exact: true }).check()
      await edit.getByRole('combobox', { name: 'Lý do từ chối' }).selectOption('other')
      await edit.getByRole('button', { name: 'Cập nhật', exact: true }).click()
      await expect(edit.getByText('Vui lòng nhập lý do từ chối.', { exact: true })).toBeVisible()
      await edit.getByRole('textbox', { name: 'Lý do từ chối' }).fill('  Ảnh không rõ món đồ  ')
      await edit.getByRole('button', { name: 'Cập nhật', exact: true }).click()
      await expect(page.getByText(`Đã cập nhật trạng thái bài ${post.code}.`)).toBeVisible()
      await expect(rowOf(page, post.title).getByText('Đã từ chối', { exact: true })).toBeVisible()

      await page.reload()
      await searchFor(page, post.title)
      const detailPromise = page.waitForEvent('popup')
      await rowOf(page, post.title).getByRole('link', { name: post.title, exact: true }).click()
      const detail = await detailPromise
      await expect(detail.getByRole('heading', { level: 1, name: post.title })).toBeVisible()
      const history = detail.getByRole('region', { name: 'Lịch sử trạng thái' })
      await history.getByRole('button', { name: 'Mở rộng lịch sử trạng thái' }).click()
      await expect(history.getByText('Đã từ chối', { exact: true })).toBeVisible()
      await expect(history.getByText('Lý do: Ảnh không rõ món đồ', { exact: true })).toBeVisible()
      await detail.close()
    })

    test('hủy ẩn không đổi bài, ẩn bắt buộc lý do và hiện lại giữ nguyên trạng thái', async ({
      page,
      api,
    }) => {
      const post = await preparePost(api, 'Ví ẩn hiện', { approve: true })
      await openWorkspace(page, manager)
      await searchFor(page, post.title)
      await rowOf(page, post.title)
        .getByRole('button', { name: 'Ẩn bài đăng', exact: true })
        .click()
      const hide = page.getByRole('dialog', { name: 'Ẩn bài đăng', exact: true })
      await hide.getByRole('button', { name: 'Hủy', exact: true }).click()
      await expect(rowOf(page, post.title).getByText('Đã ẩn', { exact: true })).toHaveCount(0)

      await rowOf(page, post.title)
        .getByRole('button', { name: 'Ẩn bài đăng', exact: true })
        .click()
      await hide.getByRole('button', { name: 'Ẩn bài đăng', exact: true }).click()
      await expect(
        hide.getByText('Vui lòng nhập lý do ẩn bài đăng.', { exact: true })
      ).toBeVisible()
      await hide.getByRole('textbox', { name: 'Lý do ẩn bài đăng' }).fill('Chứa thông tin cá nhân')
      await hide.getByRole('button', { name: 'Ẩn bài đăng', exact: true }).click()
      await expect(page.getByText(`Đã ẩn bài đăng ${post.code}.`)).toBeVisible()
      await expect(rowOf(page, post.title).getByText('Đã ẩn', { exact: true })).toBeVisible()
      await expect(rowOf(page, post.title).getByText('Đang tìm', { exact: true })).toBeVisible()

      await page.reload()
      await searchFor(page, post.title)
      const token = await tokenOf(api, manager)
      const savedPost = await api.get(`backoffice/posts/${post.id}`, { headers: bearer(token) })
      expect(savedPost.status()).toBe(200)
      expect((await savedPost.json()).data.hiddenReason).toBe('Chứa thông tin cá nhân')
      await rowOf(page, post.title)
        .getByRole('button', { name: 'Hiện lại bài đăng', exact: true })
        .click()
      const show = page.getByRole('dialog', { name: 'Hiện lại bài đăng', exact: true })
      await expect(show.getByRole('textbox')).toHaveCount(0)
      await show.getByRole('button', { name: 'Hiện lại bài đăng', exact: true }).click()
      await expect(page.getByText(`Đã hiện lại bài đăng ${post.code}.`)).toBeVisible()
      await expect(rowOf(page, post.title).getByText('Đã ẩn', { exact: true })).toHaveCount(0)
      await expect(rowOf(page, post.title).getByText('Đang tìm', { exact: true })).toBeVisible()
    })

    test('lỗi danh sách cho thử lại, lỗi cập nhật giữ hộp thoại và dữ liệu cũ cho đến khi lưu thành công', async ({
      page,
      api,
    }) => {
      const post = await preparePost(api, 'Ví xử lý lỗi quản lý')
      const listUrl = /\/api\/backoffice\/posts$/
      const statusUrl = `**/api/backoffice/posts/${post.id}/status`
      const fail = (message) => (route) =>
        route.fulfill({
          status: 503,
          headers: CORS,
          json: { success: false, message },
        })
      await page.route(listUrl, fail('Danh sách tạm thời không khả dụng.'))
      await openWorkspace(page, manager)
      const alert = page
        .getByRole('alert')
        .filter({ hasText: 'Danh sách tạm thời không khả dụng.' })
      await expect(alert).toBeVisible()
      await page.unroute(listUrl)
      await alert.getByRole('button', { name: 'Thử lại', exact: true }).click()
      await searchFor(page, post.title)

      await page.route(statusUrl, fail('Chưa cập nhật được trạng thái.'))
      await rowOf(page, post.title)
        .getByRole('button', { name: 'Cập nhật trạng thái bài đăng' })
        .click()
      const edit = page.getByRole('dialog', { name: 'Cập nhật trạng thái', exact: true })
      await edit.getByRole('radio', { name: 'Đang tìm', exact: true }).check()
      await edit.getByRole('button', { name: 'Cập nhật', exact: true }).click()
      await expect(edit.getByRole('alert')).toHaveText('Chưa cập nhật được trạng thái.')
      const token = await tokenOf(api, manager)
      const unchanged = await api.get(`backoffice/posts/${post.id}`, { headers: bearer(token) })
      expect(unchanged.status()).toBe(200)
      expect((await unchanged.json()).data.status).toBe('pending')

      await page.unroute(statusUrl)
      await edit.getByRole('button', { name: 'Cập nhật', exact: true }).click()
      await expect(page.getByText(`Đã cập nhật trạng thái bài ${post.code}.`)).toBeVisible()
      await expect(rowOf(page, post.title).getByText('Đang tìm', { exact: true })).toBeVisible()
    })

    test('hủy cập nhật giữ trạng thái; lưu trạng thái mới làm bài rời bộ lọc cũ và xuất hiện trong bộ lọc mới', async ({
      page,
      api,
    }) => {
      const post = await preparePost(api, 'Ví đổi trạng thái trong bộ lọc')
      await openWorkspace(page, manager)
      await searchFor(page, post.title)
      const statusFilter = page
        .getByRole('region', { name: 'Bộ lọc bài đăng' })
        .getByRole('combobox', { name: 'Trạng thái' })
      await statusFilter.selectOption('pending')
      await expect(rowOf(page, post.title)).toBeVisible()
      await rowOf(page, post.title)
        .getByRole('button', { name: 'Cập nhật trạng thái bài đăng' })
        .click()
      const edit = page.getByRole('dialog', { name: 'Cập nhật trạng thái', exact: true })
      // Trạng thái hiện tại của bài có nhãn riêng
      await expect(
        edit.locator('label').filter({ hasText: 'Chờ xét duyệt' }).getByText('Hiện tại')
      ).toBeVisible()
      await edit.getByRole('radio', { name: 'Đang tìm', exact: true }).check()
      await edit.getByRole('button', { name: 'Hủy', exact: true }).click()
      await expect(
        rowOf(page, post.title).getByText('Chờ xét duyệt', { exact: true })
      ).toBeVisible()
      const token = await tokenOf(api, manager)
      const unchanged = await api.get(`backoffice/posts/${post.id}`, { headers: bearer(token) })
      expect(unchanged.status()).toBe(200)
      expect((await unchanged.json()).data.status).toBe('pending')

      await rowOf(page, post.title)
        .getByRole('button', { name: 'Cập nhật trạng thái bài đăng' })
        .click()
      await edit.getByRole('radio', { name: 'Đang tìm', exact: true }).check()
      await edit.getByRole('button', { name: 'Cập nhật', exact: true }).click()
      await expect(page.getByText(`Đã cập nhật trạng thái bài ${post.code}.`)).toBeVisible()
      await expect(rowOf(page, post.title)).toHaveCount(0)
      await expect(page.getByText('Không tìm thấy bài đăng phù hợp', { exact: true })).toBeVisible()
      await statusFilter.selectOption('searching')
      await expect(rowOf(page, post.title).getByText('Đang tìm', { exact: true })).toBeVisible()
    })
  })
}

test('lăn chuột trong danh sách chọn của bộ lọc chỉ cuộn danh sách, không kéo trang theo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 700 })
  await openWorkspace(page, MANAGERS[0])
  // Trang dài như khi bảng có nhiều dòng, rồi cuộn lên lại để thanh bộ lọc hiện ra
  await page.evaluate(() => {
    const spacer = document.createElement('div')
    spacer.style.height = '3000px'
    document.querySelector('main').append(spacer)
  })
  await page.mouse.move(700, 500)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(300)
  await page.mouse.wheel(0, -200)
  await page.waitForTimeout(300)

  await page.getByRole('combobox', { name: /Danh mục/ }).click()
  const firstOption = page.locator('select:open option').first()
  await expect(firstOption).toBeVisible()
  const box = await firstOption.boundingBox()
  await page.mouse.move(box.x + 40, box.y + 60)
  const pageTop = await page.evaluate(() => window.scrollY)
  expect(pageTop).toBeGreaterThan(0)
  // Lăn nhiều nấc như chuột thật: danh sách tới cuối rồi vẫn không chuyển sang cuộn trang
  for (let notch = 0; notch < 6; notch += 1) {
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(200)
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(pageTop)
  await expect(page.locator('select:open')).toHaveCount(1)
})

test('bộ lọc còn nguyên khi sang trang khác rồi quay lại, đặt lại thì không nhớ nữa', async ({
  page,
}) => {
  await openWorkspace(page, MANAGERS[0])
  const filters = page.getByRole('region', { name: 'Bộ lọc bài đăng' })
  const status = filters.getByRole('combobox', { name: 'Trạng thái' })
  const type = filters.getByRole('combobox', { name: 'Loại bài đăng' })
  await status.selectOption('pending')
  await type.selectOption('lost')

  const sidebar = page.getByRole('navigation').first()
  await sidebar.getByRole('link', { name: /^Hàng đợi report/ }).click()
  await expect(page).toHaveURL(/\/moderator\/reports$/)
  await sidebar.getByRole('link', { name: /^Tất cả bài đăng/ }).click()
  await expect(table(page)).toBeVisible()
  await expect(status).toHaveValue('pending')
  await expect(type).toHaveValue('lost')

  await page.getByRole('button', { name: /^Đặt lại bộ lọc/ }).click()
  await expect(status).toHaveValue('')
  await sidebar.getByRole('link', { name: /^Hàng đợi report/ }).click()
  await sidebar.getByRole('link', { name: /^Tất cả bài đăng/ }).click()
  await expect(table(page)).toBeVisible()
  await expect(status).toHaveValue('')
  await expect(type).toHaveValue('')
})

test('sắp xếp cũ nhất trước theo thời gian đăng, không tính là bộ lọc, đặt lại thì về mới nhất', async ({
  page,
}) => {
  await openWorkspace(page, MANAGERS[0])
  const filters = page.getByRole('region', { name: 'Bộ lọc bài đăng' })
  const sort = filters.getByRole('combobox', { name: 'Sắp xếp' })
  await expect(sort).toHaveValue('newest')

  const oldestResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/backoffice/posts?') && response.url().includes('sort=oldest')
  )
  await sort.selectOption('oldest')
  expect((await oldestResponse).ok()).toBe(true)
  // Thời gian đăng hiện dạng "hh:mm dd/mm/yyyy": dòng trên không mới hơn dòng dưới
  const times = await table(page)
    .getByRole('row')
    .locator('td:nth-child(3) > div:first-child')
    .allTextContents()
  const keys = times.map((text) => {
    const [time, date] = text.trim().split(' ')
    return `${date.split('/').reverse().join('-')} ${time}`
  })
  expect(keys.length).toBeGreaterThan(1)
  expect(keys).toEqual([...keys].sort())
  // Chỉ đổi thứ tự thì chưa có bộ lọc nào để đặt lại
  await expect(page.getByRole('button', { name: /^Đặt lại bộ lọc/ })).toHaveCount(0)

  await filters.getByRole('combobox', { name: 'Loại bài đăng' }).selectOption('lost')
  await page.getByRole('button', { name: /^Đặt lại bộ lọc/ }).click()
  await expect(sort).toHaveValue('newest')
})
