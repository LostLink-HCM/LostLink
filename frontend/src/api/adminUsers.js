import { api } from '../lib/api'
import { downloadCsvFromApi } from '../lib/csv'
import { toAdminUser } from '../lib/admin/users'

const ACTION_PATHS = {
  lock: 'lock',
  unlock: 'unlock',
  grant: 'grant-moderator',
  revoke: 'revoke-moderator',
}

export async function listAdminUsers({ query = '', role = '', status = '', sort = 'newest' } = {}) {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  if (role) params.set('role', role)
  if (status) params.set('status', status)
  params.set('sort', sort)

  const { data } = await api.get(`/admin/users?${params}`)
  return {
    ...data,
    items: data.items.map(toAdminUser),
  }
}

export function downloadAdminUsersCsv({
  query = '',
  role = '',
  status = '',
  sort = 'newest',
} = {}) {
  return downloadCsvFromApi(
    '/admin/users/export.csv',
    { q: query.trim(), role, status, sort },
    'LostLink_Danh_sach_nguoi_dung.csv'
  )
}

export async function getAdminUser(id) {
  const { data } = await api.get(`/admin/users/${encodeURIComponent(id)}`)
  return toAdminUser(data)
}

export async function applyAdminUserAction(id, action, reason = '') {
  const path = ACTION_PATHS[action]
  if (!path) throw new Error('Thao tác không hợp lệ.')
  const { data } = await api.patch(`/admin/users/${encodeURIComponent(id)}/${path}`, {
    reason: reason.trim(),
  })
  return toAdminUser(data)
}
