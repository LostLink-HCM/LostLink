import { performance } from 'node:perf_hooks'
import { expect, test } from '../helpers/auth.js'

const MAX_RESPONSE_MS = 2000
const feed = (page) => page.getByRole('region', { name: 'Danh sách bài đăng' })
const cards = (page) => feed(page).getByRole('article')
const filters = (page) => page.getByRole('complementary', { name: 'Bộ lọc bài đăng' })

const waitForPaint = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  )

const assertWithinTwoSeconds = (elapsed, action) => {
  expect(elapsed, `${action} took ${(elapsed / 1000).toFixed(2)}s`).toBeLessThan(MAX_RESPONSE_MS)
}

const isPostListResponse = (response, parameter, value) => {
  const url = new URL(response.url())
  return (
    url.pathname.endsWith('/api/posts') &&
    url.searchParams.get(parameter) === value &&
    response.ok()
  )
}

const openHomeFeed = async (page) => {
  // Đợi navigation hoàn tất, sau đó xác nhận dữ liệu đã xuất hiện và ít nhất một frame đã vẽ.
  await page.goto('/')
  await expect(cards(page).first()).toBeVisible()
  await waitForPaint(page)
}

test.beforeEach(async ({ page }) => {
  // Tránh phụ thuộc mạng ngoài khi chờ giao diện bài đăng hiển thị.
  await page.route('**/*', (route) => {
    const request = route.request()
    const { hostname } = new URL(request.url())
    const external = hostname !== 'localhost' && hostname !== '127.0.0.1'
    return request.resourceType() === 'image' && external ? route.abort() : route.fallback()
  })
})

test.describe('NFR-09 - thời gian hiển thị trên trình duyệt', () => {
  test('hiển thị danh sách bài đầu tiên trong 2 giây', async ({ page }) => {
    const startedAt = performance.now()
    await openHomeFeed(page)
    assertWithinTwoSeconds(performance.now() - startedAt, 'initial post list render')
  })

  test('hiển thị kết quả lọc trong 2 giây', async ({ page }) => {
    await openHomeFeed(page)
    const filterResponse = page.waitForResponse((response) =>
      isPostListResponse(response, 'type', 'lost')
    )
    const startedAt = performance.now()
    await filters(page).getByRole('button', { name: 'Mất đồ', exact: true }).click()
    await filterResponse
    await expect(cards(page).first()).toBeVisible()
    await waitForPaint(page)
    assertWithinTwoSeconds(performance.now() - startedAt, 'filtered post list render')
  })

  test('hiển thị kết quả tìm kiếm trong 2 giây', async ({ page }) => {
    await openHomeFeed(page)
    const searchResponse = page.waitForResponse((response) =>
      isPostListResponse(response, 'q', 'Võ Văn Tần')
    )
    const startedAt = performance.now()
    const search = page.getByRole('searchbox', { name: 'Tìm bài đăng' }).filter({ visible: true })
    await search.first().fill('Võ Văn Tần')
    await search.first().press('Enter')
    await searchResponse
    await expect(
      cards(page).filter({ hasText: 'Rơi CCCD dọc đường Võ Văn Tần khi đi bộ ra trạm xe buýt' })
    ).toBeVisible()
    await waitForPaint(page)
    assertWithinTwoSeconds(performance.now() - startedAt, 'searched post render')
  })
})
