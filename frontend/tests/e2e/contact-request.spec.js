import { createAccount, expect, loginThroughUi, test } from '../helpers/auth.js'
import { bearer, createPost, tokenOf } from '../helpers/posts.js'

const INTRO = 'Chào bạn, mình nghĩ món này là của mình.'

// Chủ bài có một bài đã duyệt, một tài khoản khác gửi yêu cầu trò chuyện tới bài đó
async function incomingRequest(api) {
  const owner = await createAccount(api)
  const requester = await createAccount(api)
  const ownerToken = await tokenOf(api, owner)
  const title = `Bài nhận yêu cầu ${Date.now().toString(36)}`
  const post = await createPost(api, ownerToken, { title, type: 'found' })
  const sent = await api.post(`posts/${post.id}/claim/request`, {
    headers: bearer(await tokenOf(api, requester)),
    data: { message: INTRO },
  })
  expect(sent.status()).toBe(201)
  return { owner, ownerToken, requester, title }
}

test.describe('Trả lời yêu cầu trò chuyện', () => {
  test('bấm Từ chối phải xác nhận; huỷ thì giữ yêu cầu, xác nhận thì khoá hội thoại', async ({
    page,
    api,
  }) => {
    const { owner, ownerToken, requester, title } = await incomingRequest(api)

    await page.goto('/login')
    await loginThroughUi(page, owner)
    await page.waitForURL((url) => !url.pathname.startsWith('/login'))
    await page.goto('/messages')
    await page.getByRole('button', { name: new RegExp(requester.username) }).click()
    await expect(page.getByText(`${requester.username} muốn trò chuyện`)).toBeVisible()

    // Huỷ: chưa gửi gì lên server, yêu cầu vẫn chờ trả lời
    await page.getByRole('button', { name: 'Từ chối', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Từ chối yêu cầu trò chuyện?' })
    await expect(dialog).toContainText(title)
    await dialog.getByRole('button', { name: 'Huỷ', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Đồng ý', exact: true })).toBeVisible()

    // Xác nhận: gửi ngay, không còn bước chờ hoàn tác
    await page.getByRole('button', { name: 'Từ chối', exact: true }).click()
    const declined = page.waitForResponse(
      (response) =>
        /\/api\/claims\/[^/]+\/decline$/.test(response.url()) &&
        response.request().method() === 'POST'
    )
    await dialog.getByRole('button', { name: 'Từ chối', exact: true }).click()
    expect((await declined).status()).toBe(200)
    await expect(page.getByText('Yêu cầu trò chuyện đã bị từ chối.')).toBeVisible()
    await expect(page.getByRole('button', { name: /Hoàn tác/ })).toHaveCount(0)

    const claims = await api.get('claims', { headers: bearer(ownerToken) })
    const incoming = (await claims.json()).data.items.find((claim) => claim.post.title === title)
    expect(incoming.status).toBe('rejected')
  })
})

test.describe('U08 - Liên hệ và trao trả', () => {
  test('duyệt liên hệ, nhắn tin, đóng/mở lại, xác nhận trao trả và gửi đánh giá', async ({
    page,
    api,
  }) => {
    const finder = await createAccount(api)
    const owner = await createAccount(api)
    const finderToken = await tokenOf(api, finder)
    const ownerToken = await tokenOf(api, owner)
    const post = await createPost(api, finderToken, {
      title: `Ví trao trả ${Date.now()}`,
      type: 'found',
    })
    const request = await api.post(`posts/${post.id}/claim/request`, {
      headers: bearer(ownerToken),
      data: { message: 'Mình nghĩ chiếc ví này là của mình.' },
    })
    expect(request.status()).toBe(201)

    await page.goto('/login')
    await loginThroughUi(page, finder)
    await page.waitForURL((url) => !url.pathname.startsWith('/login'))
    await page.goto('/messages')
    await page.getByRole('button', { name: new RegExp(owner.username) }).click()
    await expect(page.getByText(`${owner.username} muốn trò chuyện`)).toBeVisible()
    const acceptedResponse = page.waitForResponse(
      (response) =>
        /\/api\/claims\/[^/]+\/accept$/.test(response.url()) &&
        response.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Đồng ý', exact: true }).click()
    const accepted = await acceptedResponse
    expect(accepted.status()).toBe(200)
    const { conversationId } = (await accepted.json()).data
    await expect(page.getByRole('region', { name: 'Trao trả' })).toBeVisible()

    await page
      .getByLabel(`Tin nhắn cho ${owner.username}`)
      .fill('Mình giữ ví giúp bạn, hẹn gặp nhé.')
    await page.getByRole('button', { name: 'Gửi', exact: true }).click()
    await expect(
      page.locator('p').filter({ hasText: 'Mình giữ ví giúp bạn, hẹn gặp nhé.' })
    ).toBeVisible()
    await page.getByRole('button', { name: 'Thông tin hội thoại và chỗ hẹn' }).click()
    await expect(page.locator('#chat-trade-panel')).toBeVisible()

    await page.getByRole('button', { name: 'Tuỳ chọn hội thoại' }).click()
    await page.getByRole('menuitem', { name: 'Đóng hội thoại' }).click()
    await expect(page.getByRole('dialog', { name: 'Đóng hội thoại?' })).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Đóng hội thoại' }).click()
    await expect(page.getByRole('button', { name: 'Mở lại hội thoại' })).toBeVisible()
    await page.getByRole('button', { name: 'Mở lại hội thoại' }).click()
    await expect(page.getByRole('region', { name: 'Trao trả' })).toBeVisible()

    const ownerConfirmed = await api.post(`conversations/${conversationId}/confirm`, {
      headers: bearer(ownerToken),
    })
    expect(ownerConfirmed.status()).toBe(200)
    await page.getByRole('button', { name: 'Tôi đã trao trả đồ' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/messages/${conversationId}/review$`))
    await expect(
      page.getByRole('heading', { name: 'Cảm ơn bạn đã trả đồ về đúng chủ!' })
    ).toBeVisible()
    await page.getByRole('button', { name: 'Gửi lời cảm ơn' }).click()
    await expect(page.getByRole('alert')).toContainText('Vui lòng chọn số sao đánh giá.')
    await page.getByRole('radio', { name: /5 sao/ }).click()
    await page.getByRole('button', { name: 'Đúng hẹn' }).click()
    await page.getByLabel('Gửi họ vài dòng').fill('Cảm ơn bạn đã đến đúng giờ.')
    await page.getByRole('button', { name: 'Gửi lời cảm ơn' }).click()
    await expect(page.getByText('Bạn đã đánh giá giao dịch này')).toBeVisible()
    const detail = await api.get(`conversations/${conversationId}`, {
      headers: bearer(finderToken),
    })
    expect((await detail.json()).data.review).toMatchObject({
      rating: 5,
      comment: 'Cảm ơn bạn đã đến đúng giờ.',
    })
  })
})
