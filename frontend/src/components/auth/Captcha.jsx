import { Turnstile } from '@marsidev/react-turnstile'
import { CAPTCHA_SITE_KEY } from '../../hooks/useCaptcha'

// Widget Cloudflare Turnstile, dùng kèm useCaptcha
export default function Captcha({ onToken }) {
  if (!CAPTCHA_SITE_KEY) return null
  return (
    <Turnstile
      siteKey={CAPTCHA_SITE_KEY}
      onSuccess={onToken}
      onExpire={() => onToken('')}
      onError={() => onToken('')}
      options={{ language: 'vi', size: 'flexible', theme: 'light' }}
    />
  )
}
