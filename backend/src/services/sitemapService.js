const env = require('../config/env')
const { Post } = require('../models')
const { publicCondition } = require('./postService')

// Một sitemap chứa tối đa 50.000 URL
const MAX_URLS = 50_000
// Trang công khai cố định, không cần đăng nhập
const STATIC_PATHS = ['/', '/trending', '/leaderboard']

const XML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }
const escapeXml = (text) => text.replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch])

const urlEntry = (loc, lastmod) =>
  `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod.toISOString()}</lastmod>` : ''}</url>`

// Sitemap cho máy tìm kiếm: trang cố định và mọi bài đang công khai, URL theo domain frontend
const buildSitemap = async (now = Date.now()) => {
  const base = env.clientUrl.replace(/\/+$/, '')
  const posts = await Post.find(publicCondition(now))
    .sort({ createdAt: -1 })
    .limit(MAX_URLS - STATIC_PATHS.length)
    .select('type slug updatedAt')
    .lean()

  const entries = [
    ...STATIC_PATHS.map((path) => urlEntry(`${base}${path}`)),
    ...posts.map((post) =>
      urlEntry(`${base}/${Post.TYPE_SLUGS[post.type]}/${post.slug}`, post.updatedAt)
    ),
  ]

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
}

module.exports = { buildSitemap }
