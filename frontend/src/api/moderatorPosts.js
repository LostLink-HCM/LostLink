import { api } from '../lib/api'
import { downloadCsvFromApi } from '../lib/csv'
import { sortParam } from '../lib/backoffice/posts'
import { toReviewPost } from '../lib/moderator/reviewPosts'

const pendingPostQueryFilters = (filters = {}) => ({
  q: filters.query?.trim(),
  category: filters.category,
  type: filters.type,
  area: filters.district,
  from: filters.from,
  to: filters.to,
  sort: sortParam(filters.sort),
})

export async function listModeratorPendingPosts(filters = {}) {
  const queryFilters = pendingPostQueryFilters(filters)

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(queryFilters)) {
    if (value) params.set(key, value)
  }

  const query = params.toString()
  const response = await api.get(`/moderator/posts${query ? `?${query}` : ''}`)
  return response.data.items.map(toReviewPost)
}

export function downloadModeratorPendingPostsCsv(filters = {}) {
  return downloadCsvFromApi(
    '/moderator/posts/export.csv',
    pendingPostQueryFilters(filters),
    'LostLink_Bai_dang_cho_duyet.csv'
  )
}

export async function getModeratorPendingPost(id) {
  const response = await api.get(`/moderator/posts/${encodeURIComponent(id)}`)
  return toReviewPost(response.data)
}

export async function approveModeratorPendingPost(id) {
  const response = await api.post(`/moderator/posts/${encodeURIComponent(id)}/approve`, {})
  return response.data
}

export async function rejectModeratorPendingPost(id, reason) {
  const response = await api.post(`/moderator/posts/${encodeURIComponent(id)}/reject`, { reason })
  return response.data
}
