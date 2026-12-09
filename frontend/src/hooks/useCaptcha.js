import { useState } from 'react'

export const CAPTCHA_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY

// Giữ token Turnstile của form. Token chỉ dùng được một lần nên gửi xong phải reset:
// đổi key để widget dựng lại và lấy token mới
export default function useCaptcha() {
  const [token, setToken] = useState('')
  const [key, setKey] = useState(0)

  const reset = () => {
    setToken('')
    setKey((k) => k + 1)
  }

  return { key, token, setToken, reset, ready: !CAPTCHA_SITE_KEY || Boolean(token) }
}
