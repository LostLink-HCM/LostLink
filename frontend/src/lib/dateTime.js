const vnDateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// Thời điểm theo giờ Việt Nam dạng 'HH:mm dd/MM/yyyy'. Thiếu hoặc không hợp lệ thì trả ''
export function formatDateTime(value) {
  if (value == null || value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const fields = Object.fromEntries(
    vnDateTimeFormat.formatToParts(date).map(({ type, value: part }) => [type, part])
  )
  return `${fields.hour}:${fields.minute} ${fields.day}/${fields.month}/${fields.year}`
}
