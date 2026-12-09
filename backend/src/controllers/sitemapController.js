const asyncHandler = require('../utils/asyncHandler')
const sitemapService = require('../services/sitemapService')

const getSitemap = asyncHandler(async (req, res) => {
  const xml = await sitemapService.buildSitemap()
  // Máy tìm kiếm không đọc sitemap liên tục, cache 1 giờ để đỡ truy vấn CSDL
  res.set('Cache-Control', 'public, max-age=3600')
  res.type('application/xml').send(xml)
})

module.exports = { getSitemap }
