// yyyy-mm-dd → dd/mm/yyyy
export const toDisplayDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ''
}

// Nhận dd/mm/yyyy hoặc yyyy-mm-dd, trả yyyy-mm-dd; ngày không có thật trả ''
export const toIsoDate = (value) => {
  const input = value.trim()
  const displayMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input)
  const match = displayMatch ? [null, displayMatch[3], displayMatch[2], displayMatch[1]] : isoMatch

  if (!match) return ''

  const [, year, month, day] = match
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  if (
    Number(year) < 1000 ||
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() !== Number(month) - 1 ||
    parsed.getUTCDate() !== Number(day)
  ) {
    return ''
  }

  return `${year}-${month}-${day}`
}

export const DATE_INPUT_ERRORS = {
  format: 'Ngày không hợp lệ, định dạng đúng là DD/MM/YYYY.',
  future: 'Không chọn ngày trong tương lai.',
}

// Các nút chọn nhanh khoảng thời gian, tính lùi từ hôm nay (tính cả hôm nay)
export const DATE_PRESETS = [
  { days: 1, label: 'Hôm nay' },
  { days: 7, label: '7 ngày' },
  { days: 30, label: '30 ngày' },
]

export const presetRange = (days, today) => {
  const [year, month, day] = today.split('-').map(Number)
  const from = new Date(Date.UTC(year, month - 1, day - (days - 1)))
  return { from: from.toISOString().slice(0, 10), to: today }
}
