import { useEffect } from 'react'

const SITE_NAME = 'LostLink'
// Mô tả cho máy tìm kiếm hiển thị khoảng 155 ký tự
const DESCRIPTION_MAX = 155

let defaults = null

const findMeta = (attr, key) => document.head.querySelector(`meta[${attr}="${key}"]`)

const setMeta = (attr, key, content) => {
  let el = findMeta(attr, key)
  if (!content) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.append(el)
  }
  el.setAttribute('content', content)
}

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.append(el)
  }
  el.href = href
}

// Cắt mô tả theo từ, gộp khoảng trắng và xuống dòng
export const toMetaDescription = (text) => {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim()
  if (clean.length <= DESCRIPTION_MAX) return clean
  return `${clean.slice(0, DESCRIPTION_MAX - 1).replace(/\s+\S*$/, '')}…`
}

// Đặt tiêu đề, mô tả, URL chính thức cho trang và trả lại mặc định của index.html khi rời trang.
// noindex: không cho máy tìm kiếm đưa trang lên kết quả (trang đăng nhập, bài không tồn tại)
export default function usePageMeta({ title, description, path, noindex = false } = {}) {
  useEffect(() => {
    defaults ??= {
      title: document.title,
      description: findMeta('name', 'description')?.content,
    }
    const fullTitle = title ? `${title} | ${SITE_NAME}` : defaults.title
    const fullDescription = description ? toMetaDescription(description) : defaults.description
    const url = path ? new URL(path, window.location.origin).href : null

    document.title = fullTitle
    setMeta('name', 'description', fullDescription)
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', fullDescription)
    setMeta('property', 'og:url', url)
    setMeta('name', 'robots', noindex ? 'noindex' : null)
    setCanonical(url)

    return () => {
      document.title = defaults.title
      setMeta('name', 'description', defaults.description)
      setMeta('property', 'og:title', defaults.title)
      setMeta('property', 'og:description', defaults.description)
      setMeta('property', 'og:url', null)
      setMeta('name', 'robots', null)
      setCanonical(null)
    }
  }, [title, description, path, noindex])
}
