import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Badge from './Badge'
import Button from './Button'
import DataTable, { cell } from './DataTable'
import DateRange from './DateRange'
import { FilterSearch, FilterSelect } from './InlineFilterControls'
import DetailList from './DetailList'
import Dialog from './Dialog'
import EmptyState from './EmptyState'
import Field, { Select, Textarea } from './Field'
import Icon from '../common/Icon'
import IconButton from './IconButton'
import Notice from './Notice'
import Pagination from './Pagination'
import useStickyToolbar, { activeFilterLabels, scrollPageToTop } from './stickyToolbar'
import ActiveFiltersBadge from './ActiveFiltersBadge'
import ResetFiltersButton from './ResetFiltersButton'
import TypeBadge from './TypeBadge'
import UserAvatar from './UserAvatar'
import ActionLockNotice from './ActionLockNotice'
import {
  EMPTY_FILTERS,
  POST_SORT_OPTIONS,
  STATUS_LABELS,
  canTransitionPostStatus,
  getAllowedPostStatusTransitions,
  hasInvalidRange,
  timeFirst,
  validateHideReason,
} from '../../lib/backoffice/posts'
import {
  getBackofficePost,
  listBackofficePosts,
  downloadBackofficePostsCsv,
  updateBackofficePostStatus,
  updateBackofficePostVisibility,
} from '../../lib/backoffice/postsApi'
import { postPath } from '../../lib/user/homeFeed'
import { isRowBackgroundClick } from '../../lib/backoffice/rowClick'
import usePaginatedFilter from '../../hooks/usePaginatedFilter'
import useBackofficePageSize from '../../hooks/useBackofficePageSize'
import useLinkedHighlight from '../../hooks/useLinkedHighlight'
import useBackofficeActionLock from '../../hooks/useBackofficeActionLock'
import { cx, linkedHighlight } from './classes'
import { REJECT_REASONS } from '../../lib/moderator/moderation'
import { AREAS } from '../../data/homeFeed'

const AREA_OPTIONS = [...AREAS].sort((left, right) => left.localeCompare(right, 'vi'))

const STATUS_TONES = {
  pending: 'warning',
  searching: 'primary',
  contacted: 'info',
  rejected: 'danger',
  returned: 'success',
  closed: 'info',
}
const VISIBILITY_LOCKED_STATUSES = new Set(['pending', 'rejected', 'closed'])
const TYPE_LABELS = { lost: 'Mất đồ', found: 'Nhặt được' }
// Lý do nút ẩn/hiện bị khóa, hiện khi rê chuột vào nút và đọc kèm nút cho trình đọc màn hình
const VISIBILITY_LOCK_REASONS = {
  pending: 'Bài chưa được duyệt nên chưa hiện công khai, chưa cần ẩn',
  rejected: 'Bài đã bị từ chối nên không hiện công khai, không cần ẩn',
  closed: 'Bài đã đóng nên không đổi trạng thái ẩn/hiện được nữa',
}

const identityFilter = (items) => items

function Status({ value, hidden, uniformTextColor = false }) {
  const textClass = uniformTextColor ? 'text-primary' : undefined
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge tone={STATUS_TONES[value]} className="whitespace-nowrap">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
        <span className={textClass}>{STATUS_LABELS[value] || 'Không xác định'}</span>
      </Badge>
      {hidden && (
        <Badge>
          <Icon name="eyeOff" size={12} />
          <span className={textClass}>Đã ẩn</span>
        </Badge>
      )}
    </span>
  )
}

// Nút ẩn/hiện ở cột thao tác. Trạng thái không cho ẩn/hiện thì nút xám hẳn, rê chuột vào thấy lý do
// (nút đã khóa không nhận chuột nên đặt title ở khung bọc ngoài)
function VisibilityButton({ post, disabled, onClick }) {
  const lockReason = VISIBILITY_LOCKED_STATUSES.has(post.status)
    ? VISIBILITY_LOCK_REASONS[post.status]
    : ''
  const label = `${post.hidden ? 'Hiện lại' : 'Ẩn'} bài đăng`
  const reasonId = `visibility-lock-${post.id}`
  const button = (
    <IconButton
      icon={post.hidden ? 'eyeCheck' : 'eyeOff'}
      tone={lockReason ? 'muted' : post.hidden ? 'success' : 'danger'}
      tinted
      label={label}
      title={lockReason || label}
      aria-describedby={lockReason ? reasonId : undefined}
      disabled={disabled || Boolean(lockReason)}
      onClick={onClick}
    />
  )
  if (!lockReason) return button
  return (
    <span title={lockReason} className="inline-flex cursor-not-allowed">
      {button}
      <span id={reasonId} className="sr-only">
        {lockReason}
      </span>
    </span>
  )
}

// Bề rộng thẻ danh mục dài nhất (mọi danh mục và các bài đang hiện), để tên người đăng ở các dòng
// thẳng một cột ngay sau đó. sizer là các thẻ ẩn dùng để đo, đặt ở đâu trong trang cũng được
function useCategoryBadgeWidth(categoryOptions, posts) {
  const sizerRef = useRef(null)
  const [width, setWidth] = useState(0)
  const names = useMemo(
    () => [
      ...new Set(
        [
          ...categoryOptions.map((category) => category.name),
          ...posts.map((post) => post.category),
        ].filter(Boolean)
      ),
    ],
    [categoryOptions, posts]
  )
  const namesKey = names.join('|')

  useLayoutEffect(() => {
    const sizer = sizerRef.current
    if (!sizer) return undefined
    let active = true
    const measure = () => {
      if (!active) return
      const widths = [...sizer.children].map((badge) =>
        Math.ceil(badge.getBoundingClientRect().width)
      )
      setWidth(Math.max(0, ...widths))
    }
    measure()
    // Font tải xong thì chữ đổi bề rộng, đo lại
    document.fonts?.ready.then(measure)
    return () => {
      active = false
    }
  }, [namesKey])

  const sizer = (
    <div
      ref={sizerRef}
      aria-hidden="true"
      className="pointer-events-none invisible absolute flex h-0 flex-col items-start overflow-hidden"
    >
      {names.map((name) => (
        <Badge key={name}>{name}</Badge>
      ))}
    </div>
  )
  return { width, sizer }
}

function Location({ children }) {
  return (
    <div className="mt-1.5 flex items-start gap-1 text-caption text-ink-muted">
      <Icon name="pin" size={13} />
      <span className="min-w-0">{children}</span>
    </div>
  )
}

function MatchingPosts({ matches, onView }) {
  return (
    <section aria-label="Bài đăng đang matching" className="mt-5 border-t border-line pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-small font-semibold">Bài đăng đang matching</h4>
        <span className="text-caption text-ink-muted">{matches.length} bài đăng</span>
      </div>
      {matches.length ? (
        <ul className="grid gap-3">
          {matches.map(({ id, post, score }) => (
            <li
              key={id}
              className="min-w-0 rounded-lg border border-line-strong bg-surface-muted p-3.5"
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TypeBadge type={post.type} />
                  <span className="text-caption text-ink-muted">{post.postCode}</span>
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <strong className="text-title leading-tight text-primary">
                    {(score * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
                  </strong>
                  <span className="text-caption text-ink-muted">Tỷ lệ matching</span>
                </div>
              </div>
              <button
                type="button"
                className="block cursor-pointer text-left text-small font-semibold leading-relaxed text-ink hover:text-primary"
                onClick={() => onView(post.id)}
              >
                {post.title}
              </button>
              <p className="my-1 text-caption text-ink-muted">
                {post.author} · {post.dateTime}
              </p>
              <Location>{post.location}</Location>
              <p className="mt-2.5 mb-3 text-small leading-relaxed text-ink-secondary">
                {post.desc}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <Status value={post.status} hidden={post.hidden} uniformTextColor />
                <Button size="sm" onClick={() => onView(post.id)}>
                  Xem bài đăng
                  <Icon name="next" size={14} />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg bg-surface-muted p-4 text-center text-small text-ink-muted">
          Chưa có bài đăng đang matching.
        </p>
      )}
    </section>
  )
}

function getMatchesForPost(post) {
  return post?.matchingPosts || []
}

function VisibilityDialog({
  post,
  onSubmit,
  onClose,
  submitting,
  serverError,
  lockNotice,
  canAct,
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const reasonRef = useRef(null)
  const submit = (event) => {
    event.preventDefault()
    const validationError = post.hidden ? '' : validateHideReason(reason)
    if (validationError) {
      setError(validationError)
      reasonRef.current?.focus()
      return
    }
    if (canAct) onSubmit(reason.trim())
  }
  const title = post.hidden ? 'Hiện lại bài đăng' : 'Ẩn bài đăng'

  return (
    <Dialog
      size="sm"
      title={title}
      onClose={() => {
        if (!submitting) onClose()
      }}
      footer={
        <>
          <Button data-autofocus={post.hidden || undefined} onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form="post-visibility-form"
            variant={post.hidden ? 'primary' : 'danger'}
            disabled={submitting || !canAct}
          >
            {/* Đang gửi thì chỉ hiện chữ như các nút khác; hai chiều ẩn/hiện đều có icon */}
            {!submitting && <Icon name={post.hidden ? 'eye' : 'eyeOff'} size={16} />}
            {submitting ? 'Đang lưu…' : title}
          </Button>
        </>
      }
    >
      <form id="post-visibility-form" className="flex flex-col gap-3" onSubmit={submit} noValidate>
        <ActionLockNotice message={lockNotice} />
        {serverError && (
          <p role="alert" className="rounded-lg bg-danger-soft/50 p-3 text-small text-danger-ink">
            {serverError}
          </p>
        )}
        <p className="text-lead font-normal leading-relaxed text-primary [overflow-wrap:anywhere]">
          <span className="font-[400]">{post.postCode || post.id}:</span>{' '}
          <span className="font-[400]">{post.title}</span>
        </p>
        {post.hidden && (
          <p className="text-small leading-relaxed text-ink-muted">
            Bạn muốn hiện lại bài đăng này?
          </p>
        )}
        {!post.hidden && (
          <Field
            label="Lý do ẩn bài đăng"
            required
            error={error}
            hint={`${reason.length}/500 ký tự`}
          >
            {(a) => (
              <Textarea
                {...a}
                ref={reasonRef}
                data-autofocus
                rows={4}
                maxLength={500}
                value={reason}
                disabled={submitting || !canAct}
                onChange={(e) => {
                  setReason(e.target.value)
                  setError('')
                }}
                placeholder="Nhập lý do ẩn bài đăng…"
              />
            )}
          </Field>
        )}
      </form>
    </Dialog>
  )
}

export default function PostsWorkspace() {
  const pageSize = useBackofficePageSize()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const linkedPostId = searchParams.get('post')
  const focusKey = linkedPostId ? `${location.key}:${linkedPostId}` : null
  const handledFocus = useRef(null)
  const [rowFocus, setRowFocus] = useState({ key: null, id: null, missing: false })
  const [modal, setModal] = useState(null)
  const [nextStatus, setNextStatus] = useState('')
  const [statusReason, setStatusReason] = useState('')
  const [customStatusReason, setCustomStatusReason] = useState('')
  const [statusReasonError, setStatusReasonError] = useState('')
  const statusReasonRef = useRef(null)
  const [actionError, setActionError] = useState('')
  const [actionPending, setActionPending] = useState(false)
  const [csvExporting, setCsvExporting] = useState(false)
  const [notice, setNotice] = useState('')
  const [noticeTone, setNoticeTone] = useState('info')
  const [toast, setToast] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [listState, setListState] = useState({ key: null, items: [], error: '' })
  const [categoryOptions, setCategoryOptions] = useState([])
  const [detailState, setDetailState] = useState({ id: null, post: null, error: '' })
  const [previewImageIndex, setPreviewImageIndex] = useState(null)
  const [statusHistoryOpen, setStatusHistoryOpen] = useState(false)
  const detailRequest = useRef(0)
  const {
    filters,
    setFilter,
    resetFilters: resetFilterState,
    setPage,
    currentPage: paginatedPage,
  } = usePaginatedFilter({
    items: listState.items,
    initialFilters: EMPTY_FILTERS,
    filterFn: identityFilter,
    pageSize,
    rememberFilters: true,
    restoreFilters: !linkedPostId,
  })
  const invalidRange = hasInvalidRange(filters)
  const requestFilters = useMemo(
    () => ({
      status: filters.status,
      category: filters.category,
      type: filters.type,
      district: filters.district,
      from: filters.from,
      to: filters.to,
      query: debouncedQuery,
      sort: filters.sort,
    }),
    [
      filters.status,
      filters.category,
      filters.type,
      filters.district,
      filters.from,
      filters.to,
      debouncedQuery,
      filters.sort,
    ]
  )
  const requestKey = JSON.stringify([requestFilters, retryCount, focusKey])
  const listIsCurrent = listState.key === requestKey
  const queryDebouncing = filters.query.trim() !== debouncedQuery
  const loading = !invalidRange && (queryDebouncing || !listIsCurrent)
  const posts = invalidRange || queryDebouncing || !listIsCurrent ? [] : listState.items
  const filtered = posts
  const linkedRowId = rowFocus.key === focusKey ? rowFocus.id : null
  const focusedIndex = posts.findIndex((post) => post.id === linkedRowId)
  const focusedPage = focusedIndex >= 0 ? Math.floor(focusedIndex / pageSize) + 1 : null
  const finishHighlight = useCallback(() => {
    if (focusedPage != null) setPage(focusedPage)
  }, [focusedPage, setPage])
  const highlight = useLinkedHighlight(focusKey, {
    enabled: focusedPage != null,
    onExpire: finishHighlight,
  })
  const focusedPostId = highlight.active ? linkedRowId : null
  const currentPage = highlight.active ? focusedPage : paginatedPage
  const missing =
    searchParams.get('missing') === '1' || (rowFocus.key === focusKey && rowFocus.missing)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const categoryWidth = useCategoryBadgeWidth(categoryOptions, visible)
  const listError = !queryDebouncing && listIsCurrent ? listState.error : ''
  const detailId = modal?.kind === 'detail' ? modal.id : null
  const detailIsCurrent = detailState.id === detailId
  const detailMissing = detailIsCurrent && detailState.missing
  const selectedDetail = detailIsCurrent ? detailState.post : null
  const selectedFromList = modal && posts.find((post) => post.id === modal.id)
  const selected =
    modal?.kind === 'detail'
      ? detailMissing
        ? null
        : selectedDetail || selectedFromList
      : selectedFromList
  const detailPost = modal?.kind === 'detail' ? selected : null
  const lockRequired = Boolean(modal && ['edit', 'visibility'].includes(modal.kind))
  const actionLock = useBackofficeActionLock(
    lockRequired ? 'post' : null,
    lockRequired ? modal.id : null
  )
  const actionLockNotice = lockRequired ? actionLock.notice : ''
  const canMutate = !lockRequired || actionLock.canAct
  const allowedStatusTransitions = getAllowedPostStatusTransitions(selected?.status)
  const detailLoading = Boolean(detailId && !detailIsCurrent)
  const detailError = detailIsCurrent ? detailState.error : ''
  const matchingPosts = detailPost ? getMatchesForPost(detailPost) : []

  const openDetail = (id, returnId) => {
    setPreviewImageIndex(null)
    setStatusHistoryOpen(false)
    setModal({ kind: 'detail', id, ...(returnId ? { returnId } : {}) })
  }
  const closeDetail = () => {
    setPreviewImageIndex(null)
    setStatusHistoryOpen(false)
    setModal(null)
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(filters.query.trim()), 300)
    return () => window.clearTimeout(timeout)
  }, [filters.query])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    if (invalidRange || queryDebouncing) return undefined
    let active = true
    listBackofficePosts(requestFilters)
      .then((items) => {
        if (!active) return
        setListState({ key: requestKey, items, error: '' })
        if (focusKey && handledFocus.current !== focusKey) {
          handledFocus.current = focusKey
          const found = items.some((post) => post.id === linkedPostId)
          setRowFocus({ key: focusKey, id: found ? linkedPostId : null, missing: !found })
        }
        setCategoryOptions((previous) => {
          const options = new Map(previous.map((item) => [item.slug, item]))
          items.forEach((post) => {
            if (post.categorySlug) {
              options.set(post.categorySlug, {
                slug: post.categorySlug,
                name: post.category,
              })
            }
          })
          return [...options.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        })
      })
      .catch((error) => {
        if (active) setListState({ key: requestKey, items: [], error: error.message })
      })
    return () => {
      active = false
    }
  }, [invalidRange, queryDebouncing, requestFilters, requestKey, focusKey, linkedPostId])

  useEffect(() => {
    if (!detailId) return undefined
    const requestId = ++detailRequest.current
    getBackofficePost(detailId)
      .then((post) => {
        if (requestId === detailRequest.current) setDetailState({ id: detailId, post, error: '' })
      })
      .catch((error) => {
        if (requestId === detailRequest.current) {
          const missing = [404, 422].includes(error.status)
          setDetailState({
            id: detailId,
            post: null,
            missing,
            error: missing ? 'Đối tượng không còn tồn tại.' : error.message,
          })
        }
      })
    return () => {
      detailRequest.current += 1
    }
  }, [detailId])

  const updateCurrentListPost = (id, update) => {
    setListState((previous) =>
      previous.key === requestKey
        ? {
            ...previous,
            items: previous.items
              .map((post) => (post.id === id ? { ...post, ...update } : post))
              .filter((post) => !filters.status || post.status === filters.status),
          }
        : previous
    )
  }

  const changeFilter = (key, value) => {
    setRowFocus({ key: focusKey, id: null, missing: false })
    setFilter(key, value)
    setNotice('')
    scrollPageToTop()
  }
  const resetFilters = () => {
    setRowFocus({ key: focusKey, id: null, missing: false })
    resetFilterState()
    setNotice('')
    setNoticeTone('info')
    scrollPageToTop()
  }
  const exportCsv = async () => {
    setCsvExporting(true)
    try {
      await downloadBackofficePostsCsv(requestFilters)
      setNotice('Đã tải file CSV danh sách bài đăng.')
      setNoticeTone('success')
    } catch (error) {
      setNotice(error.message)
      setNoticeTone('error')
    } finally {
      setCsvExporting(false)
    }
  }
  const showUnavailablePostToast = () => {
    setToast({ message: 'Bài đăng này hiện không hiển thị trên trang người dùng.' })
  }
  const saveStatus = async () => {
    if (!selected || actionPending || !canMutate) return
    if (nextStatus === selected.status) {
      setActionError('Vui lòng chọn trạng thái khác với trạng thái hiện tại.')
      return
    }
    if (!canTransitionPostStatus(selected.status, nextStatus)) {
      setActionError('Không thể chuyển bài đăng sang trạng thái đã chọn.')
      return
    }
    const normalizedReason =
      statusReason === 'other' ? customStatusReason.trim() : statusReason.trim()
    if (nextStatus === 'rejected' && !normalizedReason) {
      setStatusReasonError('Vui lòng nhập lý do từ chối.')
      statusReasonRef.current?.focus()
      return
    }

    setActionPending(true)
    setActionError('')
    setStatusReasonError('')
    try {
      const result = await updateBackofficePostStatus(
        selected.id,
        nextStatus,
        nextStatus === 'rejected' ? normalizedReason : ''
      )
      updateCurrentListPost(selected.id, { status: result.status })
      setNotice(`Đã cập nhật trạng thái bài ${result.code || selected.postCode}.`)
      setNoticeTone('success')
      setModal(null)
    } catch (error) {
      setActionError(error.message || 'Không thể cập nhật trạng thái bài đăng.')
    } finally {
      setActionPending(false)
    }
  }
  const saveVisibility = async (reason) => {
    if (!selected || actionPending || !canMutate || VISIBILITY_LOCKED_STATUSES.has(selected.status))
      return
    const hidden = !selected.hidden
    setActionPending(true)
    setActionError('')
    try {
      const result = await updateBackofficePostVisibility(selected.id, hidden, reason.trim())
      updateCurrentListPost(selected.id, {
        hidden: result.isHidden,
        hiddenReason: result.hiddenReason || '',
      })
      setNotice(
        `Đã ${result.isHidden ? 'ẩn' : 'hiện lại'} bài đăng ${result.code || selected.postCode}.`
      )
      setNoticeTone('success')
      setModal(null)
    } catch (error) {
      setActionError(error.message || 'Không thể cập nhật trạng thái hiển thị bài đăng.')
    } finally {
      setActionPending(false)
    }
  }

  const {
    rootClassName: stickyRootClassName,
    rootStyle: stickyRootStyle,
    toolbarRef,
    toolbarClassName,
    toolbarHidden,
    revealToolbar,
  } = useStickyToolbar()
  // Bộ lọc đang bật, cho nhãn "Đang lọc" và số trên nút đặt lại
  const activeFilters = activeFilterLabels(filters, EMPTY_FILTERS, {
    status: (value) => (value === 'hidden' ? 'Đã ẩn' : STATUS_LABELS[value]),
    category: (value) => categoryOptions.find((category) => category.slug === value)?.name || value,
    type: (value) => ({ lost: 'Mất đồ', found: 'Nhặt được' })[value],
    // Thứ tự sắp xếp không tính là bộ lọc
    sort: () => '',
  })

  return (
    <div
      className={`px-6 pt-2 pb-5 text-small text-ink max-xl:px-5 max-sm:px-4 max-sm:pb-4 ${stickyRootClassName}`}
      style={stickyRootStyle}
    >
      {missing && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-danger-soft bg-danger-soft p-3 text-small text-danger-ink"
        >
          Đối tượng không còn tồn tại.
        </p>
      )}
      <ActiveFiltersBadge
        visible={toolbarHidden}
        items={activeFilters}
        onReveal={revealToolbar}
        onClear={resetFilters}
      />
      <div ref={toolbarRef} className={toolbarClassName}>
        {/* Hàng 1: thanh rộng từ 1024px thì một hàng (ô chọn vừa chữ, ô tìm lấy phần dư), hẹp hơn thì lưới.
            Hàng 2: thời gian bên trái, đặt lại và xuất CSV bên phải */}
        <section aria-label="Bộ lọc bài đăng" className="@container flex flex-col gap-y-2.5">
          <div className="grid grid-cols-1 gap-x-2 gap-y-2.5 @md:grid-cols-2 @2xl:grid-cols-3 @5xl:flex @5xl:flex-wrap">
            <FilterSearch
              value={filters.query}
              onChange={(event) => changeFilter('query', event.target.value)}
              placeholder="Tiêu đề, người đăng, khu vực…"
              fluid
            />
            <FilterSelect
              label="Trạng thái"
              fluid
              value={filters.status}
              onChange={(event) => changeFilter('status', event.target.value)}
            >
              <option value="">Tất cả</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
              <option value="hidden">Đã ẩn</option>
            </FilterSelect>
            <FilterSelect
              label="Danh mục"
              fluid
              value={filters.category}
              onChange={(event) => changeFilter('category', event.target.value)}
            >
              <option value="">Tất cả</option>
              {categoryOptions.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect
              label="Loại bài đăng"
              fluid
              value={filters.type}
              onChange={(event) => changeFilter('type', event.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="lost">Mất đồ</option>
              <option value="found">Nhặt được</option>
            </FilterSelect>
            <FilterSelect
              label="Khu vực"
              fluid
              value={filters.district}
              onChange={(event) => changeFilter('district', event.target.value)}
            >
              <option value="">Tất cả</option>
              {AREA_OPTIONS.map((district) => (
                <option key={district}>{district}</option>
              ))}
            </FilterSelect>
            <FilterSelect
              label="Sắp xếp"
              value={filters.sort}
              onChange={(event) => changeFilter('sort', event.target.value)}
              fluid
            >
              {POST_SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FilterSelect>
          </div>
          <div className="flex flex-wrap items-start gap-x-2 gap-y-2.5">
            <div className="min-w-0 flex-1">
              <DateRange from={filters.from} to={filters.to} onChange={changeFilter} inline />
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <ResetFiltersButton
                label="Đặt lại bộ lọc"
                count={activeFilters.length}
                onClick={resetFilters}
                className="shadow-md"
              />
              <Button
                className="shadow-md"
                onClick={exportCsv}
                disabled={
                  csvExporting || invalidRange || loading || Boolean(listError) || !filtered.length
                }
              >
                {csvExporting ? (
                  'Đang xuất…'
                ) : (
                  <>
                    <Icon name="download" />
                    Xuất CSV
                  </>
                )}
              </Button>
            </div>
          </div>
        </section>
        {/* Tổng số và phân trang chung một hàng phía trên bảng */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-small text-ink-muted" aria-live="polite">
            {loading ? (
              'Đang tải danh sách bài đăng…'
            ) : (
              <>
                Hiển thị {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–
                {Math.min(currentPage * pageSize, filtered.length)} trong số {filtered.length} bài
                đăng
              </>
            )}
          </p>
          <Pagination
            page={currentPage}
            total={filtered.length}
            pageSize={pageSize}
            onChange={(page) => {
              setRowFocus({ key: focusKey, id: null, missing: false })
              setPage(page)
            }}
            noun="bài đăng"
            showSummary={false}
            compact
            scrollToTop
          />
        </div>
      </div>
      {notice &&
        (noticeTone === 'error' ? (
          <p
            role="alert"
            className="mb-3.5 rounded-lg border border-danger-soft bg-danger-soft/50 px-4 py-3 text-small leading-relaxed text-danger-ink"
          >
            {notice}
          </p>
        ) : (
          <Notice>{notice}</Notice>
        ))}
      {listError && (
        <div
          role="alert"
          className="mb-3.5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-soft bg-danger-soft/50 px-4 py-3 text-small text-danger-ink"
        >
          <span>{listError}</span>
          <Button size="sm" onClick={() => setRetryCount((count) => count + 1)}>
            Thử lại
          </Button>
        </div>
      )}

      {categoryWidth.sizer}
      <DataTable
        caption="Danh sách bài đăng của cộng đồng"
        minWidth="min-w-[900px]"
        columns={[
          // Các cột khác rộng cố định vừa nội dung, cột thông tin bài đăng nhận phần còn lại.
          // Thống kê và thao tác dồn sang phải như bảng người dùng
          ['ID', 'w-[105px]'],
          ['Thông tin bài đăng'],
          ['Thời gian & Vị trí', 'w-[175px]'],
          ['Trạng thái', 'w-[140px]'],
          ['Thống kê', 'w-[115px]', 'text-right'],
          ['Thao tác', 'w-[100px]', 'text-right !pr-4'],
        ]}
        empty={
          !visible.length && (
            <div className="pb-8 text-center">
              {loading ? (
                <p className="py-16 text-small text-ink-muted">Đang tải danh sách bài đăng…</p>
              ) : listError ? (
                <>
                  <EmptyState icon="warning" title="Không tải được danh sách bài đăng" />
                  <Button onClick={() => setRetryCount((count) => count + 1)}>Thử lại</Button>
                </>
              ) : (
                <>
                  <EmptyState
                    icon="list"
                    title={
                      invalidRange
                        ? 'Khoảng thời gian chưa hợp lệ'
                        : 'Không tìm thấy bài đăng phù hợp'
                    }
                    description={
                      invalidRange
                        ? 'Vui lòng kiểm tra lại ngày bắt đầu và ngày kết thúc.'
                        : 'Thử thay đổi bộ lọc hoặc chọn khoảng thời gian khác.'
                    }
                  />
                  <Button onClick={resetFilters}>Xóa bộ lọc</Button>
                </>
              )}
            </div>
          )
        }
      >
        {visible.map((post) => (
          <tr
            key={post.id}
            ref={post.id === focusedPostId ? highlight.targetRef : null}
            data-highlighted={post.id === focusedPostId || undefined}
            onClick={(event) => {
              if (!isRowBackgroundClick(event)) return
              if (post.detailAvailable && post.slug) {
                window.open(postPath(post), '_blank', 'noopener,noreferrer')
              } else showUnavailablePostToast()
            }}
            className={cx(
              'cursor-pointer transition-colors duration-150',
              post.id === focusedPostId ? linkedHighlight : 'hover:bg-[#edf4fc]'
            )}
          >
            <td className={cell}>
              {/* Màu mã theo loại bài, cùng màu nút Mất đồ / Nhặt được ở bộ lọc trang feed */}
              <span
                title={TYPE_LABELS[post.type]}
                className={cx(
                  'whitespace-nowrap text-caption font-semibold',
                  post.type === 'lost' ? 'text-danger-ink' : 'text-success'
                )}
              >
                {post.postCode}
              </span>
              <span className="sr-only">, {TYPE_LABELS[post.type]}</span>
            </td>
            <td className={cell}>
              {post.detailAvailable && post.slug ? (
                <Link
                  to={postPath(post)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-1.5 block cursor-pointer text-left text-small font-semibold leading-relaxed text-ink hover:text-primary hover:underline underline-offset-4"
                >
                  {post.title}
                </Link>
              ) : (
                <button
                  type="button"
                  className="mb-1.5 block cursor-pointer text-left text-small font-semibold leading-relaxed text-ink hover:text-primary hover:underline underline-offset-4"
                  onClick={showUnavailablePostToast}
                >
                  {post.title}
                </button>
              )}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span
                  className="inline-flex shrink-0"
                  style={{ minWidth: categoryWidth.width || undefined }}
                >
                  <Badge>{post.category}</Badge>
                </span>
                {post.author && (
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-caption text-ink-muted">
                    <UserAvatar username={post.author} avatarUrl={post.authorAvatar} />
                    <span className="sr-only">Người đăng:</span>
                    <span className="truncate">{post.author}</span>
                  </span>
                )}
              </div>
            </td>
            <td className={cell}>
              <div className="text-caption font-semibold">{timeFirst(post.dateTime)}</div>
              <Location>{post.district}</Location>
            </td>
            <td className={cell}>
              <Status value={post.status} hidden={post.hidden} />
            </td>
            <td className={cell}>
              <div className="flex justify-end gap-1.5 whitespace-nowrap text-caption text-ink-muted">
                {[
                  ['eye', post.views, 'Lượt xem'],
                  ['comment', post.comments, 'Bình luận'],
                  ['link', post.matches, 'Ghép nối'],
                ].map(([icon, count, label]) => (
                  <span
                    key={icon}
                    title={label}
                    aria-label={`${label}: ${count}`}
                    // Số 0 mờ đi để số khác 0 (bài có lượt xem, ghép nối) nổi lên
                    className={cx(
                      'flex items-center gap-0.5',
                      count ? 'font-semibold text-ink-secondary' : 'text-ink-subtle opacity-60'
                    )}
                  >
                    <Icon name={icon} size={13} />
                    {count}
                  </span>
                ))}
              </div>
            </td>
            <td data-row-actions className={`${cell} !pr-4`}>
              <div className="flex flex-nowrap justify-end gap-1.5">
                <IconButton
                  icon="edit"
                  tone="edit"
                  tinted
                  label="Cập nhật trạng thái bài đăng"
                  onClick={() => {
                    setNextStatus(post.status)
                    setStatusReason(REJECT_REASONS[0])
                    setCustomStatusReason('')
                    setStatusReasonError('')
                    setActionError('')
                    setModal({ kind: 'edit', id: post.id })
                  }}
                />
                <VisibilityButton
                  post={post}
                  disabled={actionPending || !canMutate}
                  onClick={() => {
                    setActionError('')
                    setModal({ kind: 'visibility', id: post.id })
                  }}
                />
              </div>
            </td>
          </tr>
        ))}
      </DataTable>
      {filtered.length > 0 && (
        <div className="mt-3 flex justify-end">
          <Pagination
            page={currentPage}
            total={filtered.length}
            pageSize={pageSize}
            onChange={(page) => {
              setRowFocus({ key: focusKey, id: null, missing: false })
              setPage(page)
            }}
            noun="bài đăng"
            showSummary={false}
            compact
            scrollToTop
            label="Phân trang cuối bảng"
          />
        </div>
      )}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-ink px-4 py-2.5 text-caption font-medium text-white shadow-dialog"
        >
          {toast.message}
        </div>
      )}

      {modal?.kind === 'detail' && !selected && (
        <Dialog
          key={modal.id}
          title="Chi tiết bài đăng"
          onClose={closeDetail}
          scrollableContent
          footer={<Button onClick={closeDetail}>Đóng</Button>}
        >
          {detailLoading && (
            <p className="py-8 text-center text-small text-ink-muted">
              Đang tải chi tiết bài đăng…
            </p>
          )}
          {detailError && (
            <p role="alert" className="text-small text-danger-ink">
              {detailError}
            </p>
          )}
        </Dialog>
      )}

      {selected && modal.kind === 'detail' && (
        <Dialog
          key={selected.id}
          title="Chi tiết bài đăng"
          onClose={closeDetail}
          scrollableContent
          footer={
            modal.returnId ? (
              <>
                <Button onClick={() => openDetail(modal.returnId)}>
                  <Icon name="back" size={15} />
                  Quay lại bài trước
                </Button>
                <Button onClick={closeDetail}>Đóng</Button>
              </>
            ) : (
              <Button onClick={closeDetail}>Đóng</Button>
            )
          }
        >
          {detailLoading && (
            <p className="mb-3 text-small text-ink-muted">Đang tải đầy đủ chi tiết bài đăng…</p>
          )}
          {detailError && (
            <p
              role="alert"
              className="mb-3 rounded-lg bg-danger-soft/50 p-3 text-small text-danger-ink"
            >
              {detailError}
            </p>
          )}
          <h3 className="mb-1 text-lead font-bold leading-snug text-primary [overflow-wrap:anywhere]">
            {selected.title}
          </h3>
          <DetailList
            rows={[
              ['Mã bài đăng', selected.postCode],
              ['Người đăng', selected.author],
              ['Loại bài', selected.type === 'lost' ? 'Mất đồ' : 'Nhặt được'],
              ['Danh mục', selected.category],
              ['Ngày đăng', selected.dateTime],
              ['Vị trí', selected.location],
              [
                'Trạng thái',
                <button
                  key="status"
                  type="button"
                  aria-expanded={statusHistoryOpen}
                  aria-controls={`status-history-${selected.id}`}
                  aria-label={
                    statusHistoryOpen ? 'Ẩn lịch sử trạng thái' : 'Xem lịch sử trạng thái'
                  }
                  onClick={() => setStatusHistoryOpen((open) => !open)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <Status value={selected.status} hidden={selected.hidden} />
                  <Icon
                    name="next"
                    size={14}
                    className={`transition-transform ${statusHistoryOpen ? 'rotate-90' : ''}`}
                  />
                </button>,
              ],
            ]}
          />
          {statusHistoryOpen && (
            <section
              id={`status-history-${selected.id}`}
              aria-label="Lịch sử trạng thái"
              className="mb-3 rounded-lg border border-line bg-surface-muted p-3.5"
            >
              <h4 className="mb-3 text-small font-semibold">Lịch sử trạng thái</h4>
              {selected.statusHistory?.length ? (
                <ol className="grid gap-3">
                  {[...selected.statusHistory].reverse().map((entry, index) => (
                    <li
                      key={`${entry.status}-${entry.dateTime}-${index}`}
                      className="border-l-2 border-primary-soft pl-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="text-small font-semibold text-primary">
                          {STATUS_LABELS[entry.status] || entry.status}
                        </span>
                        {entry.dateTime && (
                          <time className="text-caption text-ink-muted">{entry.dateTime}</time>
                        )}
                      </div>
                      {entry.status === 'rejected' && (
                        <p className="mt-1 whitespace-pre-wrap text-small leading-relaxed text-ink-secondary [overflow-wrap:anywhere]">
                          Lý do: {entry.reason || 'Chưa có lý do được lưu.'}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-small text-ink-muted">
                  {selected.status === 'rejected'
                    ? 'Bài đăng đang bị từ chối nhưng chưa có lý do được lưu.'
                    : 'Chưa có lịch sử trạng thái.'}
                </p>
              )}
            </section>
          )}
          <section
            aria-label="Thống kê bài đăng"
            className="mb-3 rounded-lg border border-line bg-surface-muted px-3.5 py-2"
          >
            <h4 className="mb-1 border-b border-line-subtle py-2 text-small font-semibold text-primary">
              Thống kê
            </h4>
            <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-4">
              {detailLoading ? (
                <p className="col-span-full py-2 text-center text-caption text-ink-muted">
                  Đang tải thống kê...
                </p>
              ) : (
                [
                  ['Lượt xem', selected.views],
                  ['Lượt bình luận', selected.comments],
                  ['Lượt yêu thích', selected.likes],
                  ['Lượt lưu', selected.saves],
                ].map(([label, count]) => (
                  <div key={label} className="py-2 text-center">
                    <div className="text-caption text-ink-muted">{label}</div>
                    <div className="text-small font-semibold text-ink">{count ?? 0}</div>
                  </div>
                ))
              )}
            </div>
          </section>
          {selected.hidden && selected.hiddenReason && (
            <section
              aria-label="Lý do ẩn bài đăng"
              className="mt-3.5 rounded-lg border border-danger-soft bg-danger-soft/50 px-3.5 py-3 text-small leading-relaxed text-danger-ink"
            >
              <strong>Lý do ẩn bài đăng</strong>
              <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">
                {selected.hiddenReason}
              </p>
            </section>
          )}
          <h4 className="mt-3.5 mb-2 text-small font-semibold">Nội dung mô tả</h4>
          <p className="rounded-lg border border-primary-soft bg-primary-subtle px-3.5 py-3 text-small leading-relaxed [overflow-wrap:anywhere]">
            {selected.desc}
          </p>
          {selected.images?.length > 0 && (
            <>
              <h4 className="mt-3.5 mb-2 text-small font-semibold">Hình ảnh đính kèm</h4>
              <div className="flex flex-wrap gap-3">
                {selected.images.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={`Phóng to ảnh ${index + 1} của bài ${selected.title}`}
                    onClick={() => setPreviewImageIndex(index)}
                    className="cursor-zoom-in rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <img
                      src={src}
                      alt={`Ảnh ${index + 1} của bài ${selected.title}`}
                      loading="lazy"
                      className="size-28 rounded-lg object-cover"
                    />
                  </button>
                ))}
              </div>
            </>
          )}
          <MatchingPosts matches={matchingPosts} onView={(id) => openDetail(id, selected.id)} />
        </Dialog>
      )}

      {selected &&
        modal?.kind === 'detail' &&
        previewImageIndex !== null &&
        selected.images?.[previewImageIndex] && (
          <Dialog
            key="image-preview"
            size="lg"
            title="Hình ảnh"
            onClose={() => setPreviewImageIndex(null)}
          >
            <div className="flex items-center justify-center gap-3">
              <IconButton
                icon="back"
                label="Xem ảnh trước"
                bordered
                size={36}
                disabled={previewImageIndex === 0}
                onClick={() => setPreviewImageIndex((index) => index - 1)}
              />
              <div className="flex min-w-0 flex-1 justify-center">
                <img
                  src={selected.images[previewImageIndex]}
                  alt={`Ảnh ${previewImageIndex + 1} của bài ${selected.title}`}
                  className="max-h-[calc(100dvh-180px)] max-w-full rounded-lg object-contain"
                />
              </div>
              <IconButton
                icon="next"
                label="Xem ảnh tiếp theo"
                bordered
                size={36}
                disabled={previewImageIndex === selected.images.length - 1}
                onClick={() => setPreviewImageIndex((index) => index + 1)}
              />
            </div>
            <p className="mt-3 text-center text-caption text-ink-muted">
              {previewImageIndex + 1}/{selected.images.length}
            </p>
          </Dialog>
        )}

      {selected && modal.kind === 'edit' && (
        <Dialog
          size="sm"
          title="Cập nhật trạng thái"
          scrollableContent
          onClose={() => {
            if (!actionPending) setModal(null)
          }}
          footer={
            <>
              <Button onClick={() => setModal(null)} disabled={actionPending}>
                Hủy
              </Button>
              <Button
                variant="primary"
                onClick={saveStatus}
                disabled={
                  actionPending ||
                  !canMutate ||
                  nextStatus === selected.status ||
                  !canTransitionPostStatus(selected.status, nextStatus)
                }
              >
                {actionPending ? (
                  <span
                    aria-hidden="true"
                    className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  />
                ) : null}
                {actionPending ? 'Đang lưu…' : 'Cập nhật'}
              </Button>
            </>
          }
        >
          <ActionLockNotice message={actionLockNotice} />
          {actionError && (
            <p
              role="alert"
              className="mb-3 rounded-lg bg-danger-soft/50 p-3 text-small text-danger-ink"
            >
              {actionError}
            </p>
          )}
          <p className="mb-3 text-lead font-normal leading-relaxed text-primary [overflow-wrap:anywhere]">
            <span className="font-[400]">{selected.postCode || selected.id}:</span>{' '}
            <span className="font-[400]">{selected.title}</span>
          </p>
          <fieldset disabled={actionPending || !canMutate}>
            <legend className="mb-2 text-small text-ink-muted">
              Chọn trạng thái mới cho bài đăng
            </legend>
            <div className="flex flex-col gap-2">
              {Object.entries(STATUS_LABELS).map(([value, label]) => {
                const allowed = canTransitionPostStatus(selected.status, value)
                // Trạng thái không chuyển sang được: nền xám, thẻ mất màu và nhạt hẳn.
                // Trạng thái hiện tại (đang chọn sẵn) giữ màu để người xem biết bài đang ở đâu
                const current = value === selected.status
                const unavailable = !allowed && !current && nextStatus !== value
                return (
                  <label
                    key={value}
                    className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-focus ${
                      allowed
                        ? 'cursor-pointer border-primary/40 bg-primary-subtle/55 shadow-[0_2px_8px_rgba(25,52,82,0.08)] hover:border-primary/70 hover:bg-primary-subtle has-checked:border-primary has-checked:bg-primary-subtle'
                        : unavailable
                          ? 'cursor-not-allowed border-line-subtle bg-surface-muted'
                          : 'cursor-not-allowed border-line bg-surface'
                    }`}
                  >
                    <input
                      type="radio"
                      name="postStatus"
                      value={value}
                      checked={nextStatus === value}
                      disabled={!allowed}
                      onChange={() => {
                        setNextStatus(value)
                        if (value !== 'rejected') {
                          setStatusReason(REJECT_REASONS[0])
                          setCustomStatusReason('')
                        }
                        setStatusReasonError('')
                        setActionError('')
                      }}
                      className="size-4 shrink-0 appearance-none rounded-full border-2 border-ink-muted bg-white transition-colors checked:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed"
                      style={{
                        opacity: unavailable ? 0.3 : 1,
                        ...(nextStatus === value && {
                          borderColor: 'var(--color-primary)',
                          background:
                            'radial-gradient(circle, var(--color-primary) 0 42%, white 46%)',
                        }),
                      }}
                    />
                    <Badge
                      tone={unavailable ? 'neutral' : STATUS_TONES[value]}
                      className={unavailable ? 'opacity-55' : undefined}
                    >
                      <span className={unavailable ? 'text-ink-subtle' : 'text-primary'}>
                        {label}
                      </span>
                    </Badge>
                    {current && (
                      <span className="ml-auto rounded-full border border-line bg-surface px-2 py-0.5 text-caption font-semibold text-ink-muted">
                        Hiện tại
                      </span>
                    )}
                  </label>
                )
              })}
            </div>
          </fieldset>
          {allowedStatusTransitions.length === 0 && (
            <p className="mt-3 text-small text-ink-muted">
              {selected.status === 'rejected'
                ? 'Người đăng cần chỉnh sửa và gửi lại bài để tiếp tục xét duyệt.'
                : 'Bài đăng đã kết thúc; không thể đổi trạng thái tại đây.'}
            </p>
          )}
          {nextStatus === 'rejected' && (
            <div className="mt-3">
              <Field label="Lý do từ chối">
                {(a) => (
                  <Select
                    {...a}
                    value={statusReason}
                    disabled={actionPending || !canMutate}
                    onChange={(event) => {
                      setStatusReason(event.target.value)
                      setStatusReasonError('')
                      setActionError('')
                    }}
                  >
                    {REJECT_REASONS.map((reason) => (
                      <option key={reason}>{reason}</option>
                    ))}
                    <option value="other">Lý do khác</option>
                  </Select>
                )}
              </Field>
              {statusReason === 'other' && (
                <Field
                  error={statusReasonError}
                  hint={`${customStatusReason.length}/1000 ký tự`}
                  className="mt-3"
                >
                  {(a) => (
                    <Textarea
                      {...a}
                      ref={statusReasonRef}
                      aria-label="Lý do từ chối"
                      rows={4}
                      maxLength={1000}
                      value={customStatusReason}
                      disabled={actionPending || !canMutate}
                      onChange={(event) => {
                        setCustomStatusReason(event.target.value)
                        setStatusReasonError('')
                        setActionError('')
                      }}
                      placeholder="Nhập lý do không duyệt bài đăng…"
                    />
                  )}
                </Field>
              )}
            </div>
          )}
        </Dialog>
      )}

      {selected && modal.kind === 'visibility' && (
        <VisibilityDialog
          key={selected.id}
          post={selected}
          onSubmit={saveVisibility}
          submitting={actionPending}
          serverError={actionError}
          lockNotice={actionLockNotice}
          canAct={canMutate}
          onClose={() => {
            if (!actionPending) setModal(null)
          }}
        />
      )}
    </div>
  )
}
