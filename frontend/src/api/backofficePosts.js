import { api } from '../lib/api'
import { downloadCsvFromApi } from '../lib/csv'
import { sortParam, toBackofficePost } from '../lib/backoffice/posts'

const postQueryFilters = (filters = {}) => ({
  q: filters.query?.trim(),
  status: filters.status === 'hidden' ? undefined : filters.status,
  isHidden: filters.status === 'hidden' ? 'true' : undefined,
  category: filters.category,
  type: filters.type,
  area: filters.district,
  from: filters.from,
  to: filters.to,
  sort: sortParam(filters.sort),
})

export async function listBackofficePosts(filters = {}) {
  const queryFilters = postQueryFilters(filters)

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(queryFilters)) {
    if (value) params.set(key, value)
  }

  const query = params.toString()
  const response = await api.get('/backoffice/posts' + (query ? '?' + query : ''))
  return response.data.items.map(toBackofficePost)
}

export function downloadBackofficePostsCsv(filters = {}) {
  return downloadCsvFromApi(
    '/backoffice/posts/export.csv',
    postQueryFilters(filters),
    'LostLink_Danh_sach_bai_dang.csv'
  )
}

export async function getBackofficePost(id) {
  const response = await api.get('/backoffice/posts/' + encodeURIComponent(id))
  return toBackofficePost(response.data)
}

export async function updateBackofficePostStatus(id, status, reason = '') {
  const response = await api.patch('/backoffice/posts/' + encodeURIComponent(id) + '/status', {
    status,
    reason,
  })
  return response.data
}

export async function approveBackofficePendingPost(id) {
  const response = await api.post('/backoffice/posts/' + encodeURIComponent(id) + '/approve', {})
  return response.data
}

export async function rejectBackofficePendingPost(id, reason) {
  const response = await api.post('/backoffice/posts/' + encodeURIComponent(id) + '/reject', {
    reason,
  })
  return response.data
}

export async function updateBackofficePostVisibility(id, isHidden, reason = '') {
  const response = await api.patch('/backoffice/posts/' + encodeURIComponent(id) + '/visibility', {
    isHidden,
    reason,
  })
  return response.data
}
