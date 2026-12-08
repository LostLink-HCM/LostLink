import { useCallback, useEffect, useRef, useState } from 'react'
import BackofficeLayout from '../../components/backoffice/BackofficeLayout'
import { createEmptyMessageState } from '../../lib/backoffice/messages'
import useBackofficeUnreadCount from '../../hooks/useBackofficeUnreadCount'
import useBackofficeMessageUnreadCount from '../../hooks/useBackofficeMessageUnreadCount'
import useSystemSettings from '../../hooks/useSystemSettings'
import { listModeratorPendingPosts } from '../../lib/moderator/reviewPosts'
import { onSocket } from '../../lib/socket'

const navigation = [
  { path: '/posts', label: 'Tất cả bài đăng', icon: 'list' },
  { path: '/review', label: 'Kiểm duyệt bài', icon: 'check' },
  { path: '/reports', label: 'Hàng đợi report', icon: 'flag' },
  { path: '/messages', label: 'Tin nhắn', icon: 'chat' },
  { path: '/notifications', label: 'Thông báo', icon: 'bell' },
]

export default function ModeratorLayout() {
  const [reviewPosts, setReviewPosts] = useState([])
  const [reviewLoading, setReviewLoading] = useState(true)
  const [reviewError, setReviewError] = useState('')
  const [messageState, setMessageState] = useState(createEmptyMessageState)
  const reviewRequestId = useRef(0)
  const { unreadCount: unreadNotifications, setUnreadCount: setNotificationUnreadCount } =
    useBackofficeUnreadCount()
  const { unreadCount: unreadMessages, refreshUnreadCount: refreshMessageUnreadCount } =
    useBackofficeMessageUnreadCount()
  const settings = useSystemSettings()
  const loadReviewPosts = useCallback(async () => {
    const requestId = ++reviewRequestId.current
    try {
      const posts = await listModeratorPendingPosts()
      if (requestId === reviewRequestId.current) {
        setReviewPosts(posts)
        setReviewError('')
      }
    } catch (error) {
      if (requestId === reviewRequestId.current) setReviewError(error.message)
    } finally {
      if (requestId === reviewRequestId.current) setReviewLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const initialRequestId = ++reviewRequestId.current
    const loadInitialReviewPosts = async () => {
      try {
        const posts = await listModeratorPendingPosts()
        if (active && initialRequestId === reviewRequestId.current) {
          setReviewPosts(posts)
          setReviewError('')
        }
      } catch (error) {
        if (active && initialRequestId === reviewRequestId.current) setReviewError(error.message)
      } finally {
        if (active && initialRequestId === reviewRequestId.current) setReviewLoading(false)
      }
    }

    void loadInitialReviewPosts()
    const unsubscribeQueue = onSocket('moderator:review-queue:changed', ({ postId, status }) => {
      if (status === 'pending') {
        void loadReviewPosts()
        return
      }
      if (!postId) return
      setReviewPosts((posts) => posts.filter((post) => post.id !== String(postId)))
      void loadReviewPosts()
    })
    const unsubscribeConnect = onSocket('connect', loadReviewPosts)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void loadReviewPosts()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      active = false
      reviewRequestId.current += 1
      unsubscribeQueue()
      unsubscribeConnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [loadReviewPosts])

  const pendingCount = reviewPosts.length
  return (
    <BackofficeLayout
      basePath="/moderator"
      tone="moderator"
      activeFallbackPath="/posts"
      navigation={navigation}
      sidebarLabel="Điều hướng moderator"
      brandLabel="LostLink"
      brandAriaLabel="LostLink - Trang chủ"
      pendingPath="/review"
      pendingCount={pendingCount}
      pendingCounts={{ '/messages': unreadMessages, '/notifications': unreadNotifications }}
      outletContext={{
        reviewPosts,
        setReviewPosts,
        reviewLoading,
        reviewError,
        reloadReviewPosts: loadReviewPosts,
        messageState,
        setMessageState,
        refreshMessageUnreadCount,
        setNotificationUnreadCount,
        ...settings,
      }}
    />
  )
}
