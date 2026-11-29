const { User } = require('../models')

// Trao trả thành công cộng cho người trả đồ; đánh giá cộng/trừ theo số sao
const RETURN_POINTS = 10
const REVIEW_POINTS = { 5: 3, 4: 1, 3: 0, 2: -1, 1: -3 }
const REPORT_ACTION_PENALTIES = { warn: 1, hide: 2, lock: 5 }

const scoreAfterDelta = (points) => {
  const currentScore = { $max: [0, { $ifNull: ['$reputationScore', 0] }] }
  const adjustedScore = { $add: [currentScore, points] }
  return points < 0 ? { $max: [0, adjustedScore] } : adjustedScore
}

const addPoints = async (userIds, points) => {
  if (!points || !userIds.length) return
  await User.updateMany(
    { _id: { $in: userIds } },
    [{ $set: { reputationScore: scoreAfterDelta(points) } }],
    { updatePipeline: true }
  )
}

const awardReturn = (userIds) => addPoints(userIds, RETURN_POINTS)

const applyReview = (userId, rating) => addPoints([userId], REVIEW_POINTS[rating])

const applyReportPenalty = async (userId, action) => {
  const points = REPORT_ACTION_PENALTIES[action] || 0
  if (!points || !userId) return null

  const user = await User.findOneAndUpdate(
    { _id: userId },
    [{ $set: { reputationScore: scoreAfterDelta(-points) } }],
    { returnDocument: 'before', timestamps: false, updatePipeline: true }
  )
    .select('reputationScore')
    .lean()

  if (!user) throw new Error('Không tìm thấy tài khoản để trừ điểm uy tín.')

  const previousScore = Number(user.reputationScore) || 0
  const currentScore = Math.max(0, Math.max(0, previousScore) - points)
  return {
    userId,
    pointsDelta: currentScore - previousScore,
    pointsDeducted: Math.max(0, Math.max(0, previousScore) - currentScore),
    previousScore,
    currentScore,
  }
}

module.exports = {
  RETURN_POINTS,
  REVIEW_POINTS,
  REPORT_ACTION_PENALTIES,
  awardReturn,
  applyReview,
  applyReportPenalty,
}
