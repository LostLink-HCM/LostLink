const { emitToRole } = require('../socket')

const emitReviewQueueChanged = ({ postId, status, actorId = null }) => {
  emitToRole('moderator', 'moderator:review-queue:changed', {
    postId: String(postId),
    status,
    actorId: actorId ? String(actorId) : null,
  })
}

module.exports = { emitReviewQueueChanged }
