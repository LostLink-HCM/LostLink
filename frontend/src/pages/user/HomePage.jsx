import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/common/Icon'
import Button from '../../components/user/Button'
import Card, { cardClass } from '../../components/user/Card'
import EmptyState from '../../components/user/EmptyState'
import { PeekCat, PeekDog } from '../../components/user/mascots/PeekPets'
import SleepingCat from '../../components/user/mascots/SleepingCat'
import { cx, focusRing } from '../../components/user/classes'
import FeedFilters from '../../components/user/home/FeedFilters'
import FilterHandle from '../../components/user/home/FilterHandle'
import HomeHero from '../../components/user/home/HomeHero'
import PostCard from '../../components/user/home/PostCard'
import RightRail from '../../components/user/home/RightRail'
import StickyPanel from '../../components/user/home/StickyPanel'
import useInfiniteScroll from '../../hooks/useInfiniteScroll'
import usePageMeta from '../../hooks/usePageMeta'
import usePostFeed from '../../hooks/usePostFeed'
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  isDefaultView,
  validateFilters,
} from '../../lib/user/homeFeed'

const scrollToTop = () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
}

// Dùng chung cho Trang chủ và Tin hot gần đây (hot), cùng bộ lọc, chỉ khác cách sắp xếp
export default function HomePage({ hot = false }) {
  const { user } = useAuth()
  usePageMeta(
    hot
      ? {
          title: 'Tin nổi bật',
          description:
            'Những tin mất đồ, nhặt được đồ được quan tâm nhiều nhất gần đây tại TP.HCM.',
          path: '/trending',
        }
      : { path: '/' }
  )
  const { now, search, keyword, filters, interactions, setHeroSearchPassed } = useOutletContext()
  const { draft, setDraft, applied, setApplied } = filters
  const [filterError, setFilterError] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [filterBarPassed, setFilterBarPassed] = useState(false)
  const filterBarRef = useCallback((bar) => {
    if (!bar) return undefined
    const observer = new IntersectionObserver(([entry]) =>
      setFilterBarPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    )
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  const swipeStart = useRef(null)

  // Lọc, tìm kiếm, sắp xếp và ẩn bài của người đã chặn đều làm ở server
  const feed = usePostFeed({ filters: applied, keyword, hot, viewerId: user?.id })

  useLayoutEffect(() => {
    if (feed.restoredScrollY != null) window.scrollTo(0, feed.restoredScrollY)
  }, [feed.restoredScrollY])

  // Áp dụng/xóa bộ lọc hoặc tìm từ khóa khi đang cuộn giữa danh sách thì đưa về đầu trang
  // để thấy kết quả mới từ bài đầu tiên
  const lastQuery = useRef(JSON.stringify([applied, keyword]))
  useEffect(() => {
    const query = JSON.stringify([applied, keyword])
    if (query === lastQuery.current) return
    lastQuery.current = query
    scrollToTop()
  }, [applied, keyword])

  // Bấm logo hoặc tab của chính trang này thì về đầu trang và tải lại danh sách
  const { key: locationKey } = useLocation()
  const lastLocationKey = useRef(locationKey)
  const { reload } = feed
  useEffect(() => {
    if (locationKey === lastLocationKey.current) return
    lastLocationKey.current = locationKey
    reload()
    scrollToTop()
  }, [locationKey, reload])

  // Danh mục đang lọc không còn tồn tại: bỏ riêng bộ lọc danh mục, giữ các tiêu chí khác
  const showAllCategories = () => {
    setDraft((prev) => ({ ...prev, category: '' }))
    setApplied((prev) => ({ ...prev, category: '' }))
  }

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const filterProps = {
    draft,
    // Hiện "Xóa lọc" khi đang chọn dở hoặc đã áp dụng bất kỳ tiêu chí nào khác mặc định
    activeCount: Math.max(countActiveFilters(draft), countActiveFilters(applied)),
    error: filterError,
    onChange: (patch) => {
      setDraft((prev) => ({ ...prev, ...patch }))
      if (patch.range !== 'custom') setApplied((prev) => ({ ...prev, ...patch }))
      setFilterError('')
    },
    pendingDates:
      draft.range === 'custom' &&
      (applied.range !== 'custom' || draft.from !== applied.from || draft.to !== applied.to),
    onApply: () => {
      const error = validateFilters(draft)
      setFilterError(error)
      if (error) return
      setApplied(draft)
      setDrawerOpen(false)
    },
    onReset: () => {
      setDraft(DEFAULT_FILTERS)
      setApplied(DEFAULT_FILTERS)
      setFilterError('')
    },
  }

  return (
    <>
      <HomeHero
        hot={hot}
        search={search}
        category={draft.category}
        onFilter={filterProps.onChange}
        onSearchPassed={setHeroSearchPassed}
      />

      <div className="mx-auto max-w-360 px-4 pt-4 pb-10 sm:px-6 lg:px-10 lg:pt-5">
        <h1 className="sr-only">{hot ? 'Tin hot gần đây' : 'Bài đăng mới trên LostLink'}</h1>

        <div ref={filterBarRef} className="mb-4 flex items-center gap-2 lg:hidden">
          {keyword && (
            <button
              type="button"
              onClick={search.onClear}
              aria-label={`Bỏ tìm "${keyword}"`}
              className={cx(
                'inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3 py-1.5 text-caption font-semibold text-primary',
                focusRing
              )}
            >
              <span className="truncate">Kết quả cho “{keyword}”</span>
              <Icon name="close" size={12} className="shrink-0" />
            </button>
          )}
          <Button size="md" className="ml-auto" onClick={() => setDrawerOpen(true)}>
            <Icon name="settings" size={14} />
            Bộ lọc
          </Button>
        </div>

        <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[268px_minmax(0,1fr)] xl:grid-cols-[268px_minmax(0,1fr)_288px]">
          <StickyPanel
            aria-label="Bộ lọc bài đăng"
            className={cx(
              cardClass,
              // Mở Danh mục hoặc Khu vực thì giới hạn chiều cao theo màn hình, phần dưới tiêu đề tự cuộn
              'hidden p-4 lg:flex lg:flex-col has-[[aria-expanded=true]]:max-h-[calc(100dvh-100px)]'
            )}
          >
            <FeedFilters {...filterProps} idPrefix="filter" scrollBody categoryPicker={false} />
          </StickyPanel>

          <section
            aria-label="Danh sách bài đăng"
            aria-busy={feed.status === 'loading'}
            className="min-w-0"
          >
            <FeedList
              hot={hot}
              feed={feed}
              now={now}
              interactions={interactions}
              defaultView={isDefaultView(applied, keyword)}
              onShowAllCategories={showAllCategories}
            />
          </section>

          {/* Cột phải cao đúng một màn hình (trừ header và khoảng hở dưới); phóng to trình duyệt
              làm nội dung dài hơn thì cuộn bên trong cột */}
          <StickyPanel aria-label="Cộng đồng" className="hidden xl:block">
            <RightRail isGuest={!user} />
          </StickyPanel>
        </main>
      </div>

      <FilterHandle
        visible={filterBarPassed && !drawerOpen}
        activeCount={countActiveFilters(applied)}
        onOpen={() => setDrawerOpen(true)}
      />

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Đóng bộ lọc"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 cursor-default border-0 bg-ink/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bộ lọc bài đăng"
            onTouchStart={(e) => {
              const { clientX, clientY } = e.touches[0]
              swipeStart.current = { x: clientX, y: clientY }
            }}
            onTouchEnd={(e) => {
              const start = swipeStart.current
              swipeStart.current = null
              if (!start) return
              const { clientX, clientY } = e.changedTouches[0]
              const dx = clientX - start.x
              if (dx < -60 && Math.abs(clientY - start.y) < Math.abs(dx) / 2) setDrawerOpen(false)
            }}
            className="absolute inset-y-0 left-0 flex w-[86%] max-w-85 flex-col rounded-r-3xl bg-surface shadow-dialog motion-safe:animate-ll-fade"
          >
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setDrawerOpen(false)}
                className={cx(
                  'grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-muted hover:bg-line-subtle',
                  focusRing
                )}
              >
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-5">
              <FeedFilters {...filterProps} idPrefix="drawer-filter" />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// Danh mục đang lọc vừa bị xoá: gợi ý bỏ bộ lọc danh mục để xem tiếp
const CATEGORY_GONE = 'CATEGORY_NOT_FOUND'

function FeedList({ hot, feed, now, interactions, defaultView, onShowAllCategories }) {
  // Cuộn gần tới cuối danh sách thì tự tải trang sau, không cần bấm nút
  const sentinel = useInfiniteScroll({
    enabled: feed.canLoadMore,
    onReach: feed.loadMore,
    itemCount: feed.items.length,
  })

  if (feed.status === 'loading') {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label="Đang tải danh sách bài đăng">
        {/* Mèo và cún ló đầu nhấp nhô trong lúc chờ */}
        <div className="flex flex-col items-center gap-2 pt-2 text-caption text-ink-subtle">
          <div
            aria-hidden="true"
            className="flex h-10 items-end gap-3 overflow-hidden border-b-2 border-line px-3"
          >
            <PeekCat className="h-full w-auto motion-safe:animate-ll-bob" />
            <PeekDog className="h-full w-auto motion-safe:animate-ll-bob [animation-delay:-0.8s]" />
          </div>
          Đang tìm tin cho bạn…
        </div>
        {[0, 1, 2].map((key) => (
          <FeedSkeleton key={key} />
        ))}
      </div>
    )
  }

  // không tải được trang đầu
  if (feed.status === 'error') {
    return (
      <Card>
        <EmptyState icon="warning" title={feed.error} />
        <div className="flex justify-center pb-10">
          {feed.errorCode === CATEGORY_GONE ? (
            <Button onClick={onShowAllCategories}>Xem tất cả danh mục</Button>
          ) : (
            <Button onClick={feed.reload}>Thử lại</Button>
          )}
        </div>
      </Card>
    )
  }

  if (!feed.items.length) {
    return (
      <Card>
        {defaultView ? (
          <EmptyState mascot="dog" title="Chưa có bài đăng phù hợp" />
        ) : (
          <EmptyState
            mascot="dog"
            title="Không tìm thấy bài đăng phù hợp"
            description="Thử từ khoá khác, mở rộng khoảng thời gian hoặc bấm “Xóa lọc”."
          />
        )}
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {feed.items.map((post, index) => {
        const state = interactions.stateOf(post)
        return (
          <PostCard
            key={post.id}
            post={post}
            rank={hot ? index + 1 : undefined}
            seen={post.viewer?.seen ?? false}
            now={now}
            commentCount={post.commentCount}
            liked={state.liked}
            likeCount={state.likes}
            onToggleLike={() => interactions.toggleLike(post)}
            saved={state.saved}
            onToggleSave={() => interactions.toggleSaved(post)}
          />
        )
      })}

      {/* Mốc vô hình cuối danh sách, đi vào vùng gần màn hình thì tải tiếp */}
      <div ref={sentinel} aria-hidden="true" />

      <div aria-live="polite" className="text-center text-caption text-ink-subtle">
        {feed.status === 'loadingMore' && <FeedSkeleton />}
        {/* Tải thêm bị lỗi: giữ nguyên danh sách và vị trí cuộn, dừng tự tải tới khi người dùng chọn */}
        {feed.error && (
          <div role="alert" className="flex flex-col items-center gap-2 py-2">
            <p className="m-0 text-danger">{feed.error}</p>
            {feed.errorCode === CATEGORY_GONE ? (
              <Button onClick={onShowAllCategories}>Xem tất cả danh mục</Button>
            ) : (
              <Button onClick={feed.retryMore}>Thử lại</Button>
            )}
          </div>
        )}
        {!feed.hasMore && !feed.error && (
          <div className="flex flex-col items-center gap-1 pt-4 pb-2">
            <SleepingCat className="h-16 w-auto" />
            <p className="m-0 font-semibold text-ink-secondary">Bạn đã xem hết tin</p>
            <p className="m-0">Đã hiển thị hết {feed.total.toLocaleString('vi-VN')} bài đăng</p>
          </div>
        )}
      </div>
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className={cx(cardClass, 'flex h-40 gap-4 p-4 text-left sm:h-56')}>
      <div className="h-full w-24 shrink-0 animate-pulse rounded-xl bg-line-subtle sm:w-44" />
      <div className="flex flex-1 flex-col gap-3 py-1">
        <div className="h-3 w-1/3 animate-pulse rounded bg-line-subtle" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-line-subtle" />
        <div className="h-3 w-full animate-pulse rounded bg-line-subtle" />
      </div>
    </div>
  )
}
