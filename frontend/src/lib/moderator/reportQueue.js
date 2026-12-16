import { formatDateTime } from '../dateTime'

export const REPORT_REASON_LABELS = {
  spam: 'Spam / Quảng cáo',
  false_info: 'Thông tin sai lệch',
  false_claim: 'Mạo nhận',
  extortion: 'Tống tiền',
  harassment: 'Quấy rối',
  other: 'Khác',
}

export const normalizeReport = (report) => {
  const target = report.target || null
  const isPost = report.targetType === 'post'
  const owner = isPost ? target?.owner : target
  const reports = Array.isArray(report.reports) ? report.reports.map(normalizeReport) : []
  return {
    ...report,
    id: String(report.id),
    targetType: report.targetType,
    target: target
      ? {
          ...target,
          id: String(target.id),
          owner: target.owner ? { ...target.owner, id: String(target.owner.id) } : target.owner,
        }
      : null,
    displayCode: isPost ? target?.code || report.id : target?.username || report.id,
    targetTitle: isPost
      ? target?.title || 'Bài đăng không còn tồn tại'
      : target?.username || 'Tài khoản không còn tồn tại',
    // Ảnh đầu tiên của bài, hoặc ảnh đại diện của tài khoản bị report
    targetImage: (isPost ? target?.coverImage : target?.avatarUrl) || '',
    reportedUser: owner?.username || '',
    reporter: report.reporter?.username || 'Tài khoản đã xóa',
    time: formatDateTime(report.createdAt),
    reasonLabel:
      report.reason === 'other' && report.description
        ? report.description
        : REPORT_REASON_LABELS[report.reason] || report.reason,
    content: report.description || '',
    warningCount: report.warningCount ?? 0,
    reportCount: (report.reportCount ?? reports.length) || 1,
    reporters: (report.reporters || []).map((user) => ({ ...user, id: String(user.id) })),
    reports,
    history: (report.relatedHistory || []).map(normalizeHistory),
  }
}

const normalizeHistory = (entry) => ({
  ...entry,
  id: String(entry.id),
  time: formatDateTime(entry.handledAt || entry.createdAt),
  reporter: entry.reporter?.username || '',
  reasonLabel:
    entry.reason === 'other' && entry.description
      ? entry.description
      : REPORT_REASON_LABELS[entry.reason] || entry.reason,
})
