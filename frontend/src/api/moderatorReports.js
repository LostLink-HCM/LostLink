import { api } from '../lib/api'
import { downloadCsvFromApi } from '../lib/csv'
import { normalizeReport } from '../lib/moderator/reportQueue'

const queryOf = ({
  query = '',
  targetType = '',
  targetId = '',
  severity = '',
  queueStatus = 'open',
  from = '',
  to = '',
  page = 1,
}) => {
  const params = new URLSearchParams()
  const values = {
    q: query.trim(),
    targetType,
    targetId,
    severity,
    queueStatus: queueStatus === 'open' ? '' : queueStatus,
    from,
    to,
    page: String(page),
  }
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value)
  }
  return params.toString()
}

export async function listModeratorReports(filters = {}) {
  const query = queryOf(filters)
  const response = await api.get(`/moderator/reports${query ? `?${query}` : ''}`)
  return {
    ...response.data,
    items: response.data.items.map(normalizeReport),
  }
}

export function downloadModeratorReportsCsv(filters = {}) {
  return downloadCsvFromApi(
    '/moderator/reports/export.csv',
    {
      q: filters.query?.trim(),
      targetType: filters.targetType,
      severity: filters.severity,
      queueStatus: filters.queueStatus === 'open' ? '' : filters.queueStatus,
      from: filters.from,
      to: filters.to,
    },
    'LostLink_Hang_doi_report.csv'
  )
}

export async function getModeratorReport(id) {
  const response = await api.get(`/moderator/reports/${encodeURIComponent(id)}`)
  return normalizeReport(response.data)
}

export async function resolveModeratorReport(id, action, reason = '') {
  const response = await api.patch(`/moderator/reports/${encodeURIComponent(id)}/resolve`, {
    action,
    reason: reason.trim(),
  })
  return response.data
}
