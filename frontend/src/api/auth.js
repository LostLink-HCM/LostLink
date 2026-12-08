import { api } from '../lib/api'

const pub = { auth: false }

export const register = (payload) => api.post('/auth/register', payload, pub)

export const verifyEmail = (payload) => api.post('/auth/verify-email', payload, pub)

export const resendCode = (email, captchaToken) =>
  api.post('/auth/resend-code', { email, captchaToken }, pub)

export const login = (payload) => api.post('/auth/login', payload, pub)

// consent: { acceptTerms, emailOptIn }, chỉ cần khi Google tạo tài khoản mới
export const googleLogin = (idToken, consent = {}) =>
  api.post('/auth/google', { idToken, ...consent }, pub)

export const forgotPassword = (email, captchaToken) =>
  api.post('/auth/forgot-password', { email, captchaToken }, pub)

export const resetPassword = (payload) => api.post('/auth/reset-password', payload, pub)

export const logout = () => api.post('/auth/logout', undefined, pub)
export const getAccount = () => api.get('/auth/me')
export const changePassword = (payload) => api.patch('/auth/password', payload)
export const requestEmailChange = (payload) => api.post('/auth/email', payload)
export const confirmEmailChange = (code) => api.post('/auth/email/verify', { code })
export const requestAccountDeletion = (confirmation) =>
  api.post('/auth/account/deletion', confirmation)
export const cancelAccountDeletion = () => api.delete('/auth/account/deletion')
