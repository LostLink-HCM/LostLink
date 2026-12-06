const nodemailer = require('nodemailer')
const env = require('../config/env')
const { categoryArchiveMessage } = require('../utils/categoryArchiveNotice')

let transporter

const getTransporter = () => {
  if (transporter !== undefined) return transporter

  const { host, port, user, pass } = env.email
  transporter =
    host && user && pass
      ? nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
      : null
  return transporter
}

// Gửi qua HTTPS
const sendViaBrevo = async ({ to, subject, text, html }) => {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.email.brevoApiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'LostLink', email: env.email.from },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  // Phản hồi lỗi từ nhà cung cấp có thể chứa lại nội dung email hoặc mã xác thực.
  if (!res.ok) throw new Error(`Brevo API ${res.status}`)
}

const sendMail = async ({ to, subject, text, html }) => {
  if (env.email.brevoApiKey) return sendViaBrevo({ to, subject, text, html })

  const tx = getTransporter()
  if (!tx) {
    if (env.nodeEnv === 'production') throw new Error('Email is not configured')
    console.log('[email:dev] Email not sent: SMTP is not configured')
    return
  }
  await tx.sendMail({ from: `LostLink <${env.email.from}>`, to, subject, text, html })
}

// Tiêu đề bài do người dùng nhập nên phải escape trước khi ghép vào HTML
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
  )

const sendVerificationCode = ({ to, code, minutes }) =>
  sendMail({
    to,
    subject: 'Mã xác thực LostLink',
    text: `Mã xác thực của bạn là ${code}. Mã có hiệu lực trong ${minutes} phút.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>Xác thực email LostLink</h2>
        <p>Nhập mã sau để kích hoạt tài khoản của bạn:</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
        <p style="color:#666">Mã có hiệu lực trong ${minutes} phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
      </div>`,
  })

const sendResetLink = ({ to, resetUrl, minutes }) =>
  sendMail({
    to,
    subject: 'Đặt lại mật khẩu LostLink',
    text: `Mở liên kết sau để đặt lại mật khẩu: ${resetUrl} (hiệu lực ${minutes} phút).`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>Đặt lại mật khẩu LostLink</h2>
        <p>Bấm vào nút bên dưới để chọn mật khẩu mới:</p>
        <p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#3B76D6;color:#fff;border-radius:8px;text-decoration:none">Đặt lại mật khẩu</a></p>
        <p style="color:#666">Liên kết có hiệu lực trong ${minutes} phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
      </div>`,
  })

// Nhắc người nhặt lâu chưa vào LostLink rằng có người đã xác minh đúng và cần liên hệ
const sendContactReminder = ({ to, postTitle, messagesUrl, reminderHours }) => {
  const reminderText = reminderHours
    ? `Đã ${reminderHours} giờ kể từ khi có người trả lời đúng câu hỏi xác minh cho bài đăng: ${postTitle}. Bạn chưa truy cập LostLink gần đây; hãy mở Tin nhắn để liên hệ ngay nhé.`
    : `Có người đã trả lời đúng câu hỏi xác minh cho bài đăng: ${postTitle}. Hãy mở Tin nhắn để liên hệ nhé.`
  return sendMail({
    to,
    subject: reminderHours
      ? 'Nhắc nhở: Có người cần liên hệ với bạn trên LostLink'
      : 'Có người cần liên hệ với bạn trên LostLink',
    text: `${reminderText}\n\nMở Tin nhắn: ${messagesUrl}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:24px auto;padding:24px;color:#24344d;line-height:1.6">
        <h2 style="margin:0 0 20px;color:#172b4d">${reminderHours ? 'Nhắc nhở liên hệ' : 'Có người cần liên hệ với bạn'}</h2>
        <p style="margin:0 0 20px">${reminderHours ? `Đã ${reminderHours} giờ kể từ khi có người trả lời đúng câu hỏi xác minh cho bài đăng:` : 'Có người đã trả lời đúng câu hỏi xác minh cho bài đăng:'} <strong style="color:#245b9e">${escapeHtml(postTitle)}</strong>. ${reminderHours ? 'Bạn chưa truy cập LostLink gần đây; hãy mở Tin nhắn để liên hệ ngay nhé.' : 'Hãy mở Tin nhắn để liên hệ nhé.'}</p>
        <p style="margin:0 0 20px"><a href="${messagesUrl}" style="display:inline-block;padding:12px 20px;background:#3B76D6;color:#fff;border-radius:8px;text-decoration:none;font-weight:700">Mở Tin nhắn</a></p>
        <p style="margin:0;color:#718096;font-size:14px">Bạn nhận email này vì đã bật nhận email từ LostLink.</p>
      </div>`,
  })
}

const sendTradeReminder = ({ to, postTitle, days, messagesUrl }) =>
  sendMail({
    to,
    subject: 'Món đồ của bạn đã được trao trả chưa?',
    text: `Hội thoại về bài "${postTitle}" đã mở hơn ${days} ngày nhưng chưa được xác nhận. Nếu đã trao trả, hãy xác nhận; nếu món đồ không khớp, hãy đóng hội thoại: ${messagesUrl}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>Món đồ đã được trao trả chưa?</h2>
        <p>Hội thoại về bài <strong>${escapeHtml(postTitle)}</strong> đã mở hơn ${days} ngày nhưng chưa được xác nhận.</p>
        <p>Nếu đã trao trả, hãy xác nhận để hoàn tất. Nếu món đồ không khớp, hãy đóng hội thoại để bài tiếp tục được tìm kiếm.</p>
        <p><a href="${messagesUrl}" style="display:inline-block;padding:12px 20px;background:#3B76D6;color:#fff;border-radius:8px;text-decoration:none">Mở tin nhắn</a></p>
        <p style="color:#666">Bạn nhận email này vì đã bật nhận email từ LostLink.</p>
      </div>`,
  })

const sendEmailChangeCode = ({ to, code, minutes }) =>
  sendMail({
    to,
    subject: 'Xác thực email mới cho tài khoản LostLink',
    text: `Mã xác thực email mới của bạn là ${code}. Mã có hiệu lực trong ${minutes} phút.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>Xác thực email mới</h2>
        <p>Nhập mã sau để dùng email này cho tài khoản LostLink của bạn:</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
        <p style="color:#666">Mã có hiệu lực trong ${minutes} phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
      </div>`,
  })

const sendAccountDeletionNotice = ({ to, username, deleteAt }) => {
  const when = deleteAt.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
  return sendMail({
    to,
    subject: 'LostLink đã nhận yêu cầu xóa tài khoản',
    text: `Tài khoản ${username} sẽ bị xóa vĩnh viễn lúc ${when}. Đăng nhập lại trước thời điểm này và chọn Hủy yêu cầu xóa nếu bạn đổi ý.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>Yêu cầu xóa tài khoản</h2>
        <p>Tài khoản <strong>${escapeHtml(username)}</strong> sẽ bị xóa vĩnh viễn lúc <strong>${when}</strong>, cùng mọi bài đăng và tin nhắn.</p>
        <p>Nếu đổi ý, hãy đăng nhập lại trước thời điểm này và chọn <strong>Hủy yêu cầu xóa</strong>.</p>
        <p style="color:#666">Nếu bạn không yêu cầu, hãy đăng nhập, hủy yêu cầu xóa và đổi mật khẩu ngay.</p>
      </div>`,
  })
}

// Gộp các bài cùng chủ vào một email khi danh mục ngừng sử dụng.
const sendCategoryArchivedNotice = ({ to, categoryName, posts }) => {
  const entries = posts.map((post) => {
    const canEdit = ['searching', 'pending'].includes(post.status)
    return {
      message: categoryArchiveMessage(post, categoryName),
      action: canEdit ? 'Chỉnh sửa bài đăng' : 'Xem bài đăng',
      url: canEdit
        ? `${env.clientUrl}/posts/${post._id}/edit`
        : `${env.clientUrl}/${post.type === 'lost' ? 'mat-do' : 'nhat-duoc'}/${post.slug}`,
    }
  })
  return sendMail({
    to,
    subject: 'Danh mục bài đăng của bạn đã ngừng sử dụng trên LostLink',
    text: entries.map(({ message, action, url }) => `${message}\n${action}: ${url}`).join('\n\n'),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Danh mục bài đăng đã ngừng sử dụng</h2>
        ${entries
          .map(
            ({ message, action, url }) => `
          <p>${escapeHtml(message)}</p>
          <p><a href="${escapeHtml(url)}">${action}</a></p>
        `
          )
          .join('')}
        <p style="color:#666">Bạn nhận email này vì đã bật nhận email về bài đăng từ LostLink.</p>
      </div>`,
  })
}

module.exports = {
  sendVerificationCode,
  sendResetLink,
  sendContactReminder,
  sendTradeReminder,
  sendEmailChangeCode,
  sendAccountDeletionNotice,
  sendCategoryArchivedNotice,
}
