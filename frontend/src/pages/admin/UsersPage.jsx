import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/common/Icon'
import Button from '../../components/backoffice/Button'
import DataTable from '../../components/backoffice/DataTable'
import Dialog from '../../components/backoffice/Dialog'
import Pagination from '../../components/backoffice/Pagination'
import useStickyToolbar, {
  activeFilterLabels,
  scrollPageToTop,
} from '../../components/backoffice/stickyToolbar'
import ActiveFiltersBadge from '../../components/backoffice/ActiveFiltersBadge'
import ResetFiltersButton from '../../components/backoffice/ResetFiltersButton'
import { cx, focusRing, linkedHighlight } from '../../components/backoffice/classes'
import {
  isCurrentUser,
  USER_ACTIONS,
  USER_FILTERS,
  USER_ROLES,
  USER_STATUSES,
  userActionUnavailable,
} from '../../lib/admin/users'
import {
  applyAdminUserAction,
  downloadAdminUsersCsv,
  getAdminUser,
  listAdminUsers,
} from '../../lib/admin/usersApi'
import usePaginatedFilter from '../../hooks/usePaginatedFilter'
import useBackofficePageSize from '../../hooks/useBackofficePageSize'
import useLinkedHighlight from '../../hooks/useLinkedHighlight'

const identityFilter = (items) => items
const completedActions = {
  lock: 'Đã khóa tài khoản',
  unlock: 'Đã mở khóa tài khoản',
  grant: 'Đã cấp quyền Moderator cho',
  revoke: 'Đã thu hồi quyền Moderator của',
}
const number = (value) => new Intl.NumberFormat('vi-VN').format(value)
const date = (value) => (value ? new Date(value).toLocaleDateString('vi-VN') : 'Chưa có')
const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
    : 'Chưa có'

const avatarTones = {
  blue: 'bg-primary-soft text-primary',
  purple: 'bg-info-soft text-info',
  teal: 'bg-success-soft text-success-ink',
  amber: 'bg-warning-soft text-warning-ink',
}

const statusTones = {
  active: 'bg-success-soft text-success-ink',
  locked: 'bg-danger-soft text-danger-ink',
  restricted: 'bg-warning-soft text-warning-ink',
}

const statusTextTones = {
  active: 'text-success-ink',
  locked: 'text-danger-ink',
  restricted: 'text-warning-ink',
}

const roleTones = {
  user: 'bg-neutral-soft text-ink-secondary',
  moderator: 'bg-primary-soft text-primary',
  admin: 'bg-info-soft text-info',
}

const roleTextTones = {
  user: 'text-ink-secondary',
  moderator: 'text-primary',
  admin: 'text-info',
}

const roleIcons = { user: 'user', moderator: 'shield', admin: 'crown' }

// Mỗi thao tác một màu: khóa đỏ, mở khóa xanh lá, cấp Mod xanh dương, thu hồi cam.
// row cho nút ở bảng (nền nhạt, rê vào mới tô đặc), solid cho nút xác nhận, soft cho nút ở hồ sơ
const actionColors = {
  lock: {
    row: 'border-danger/20 bg-danger-soft text-danger-ink hover:border-danger hover:bg-danger hover:text-white',
    solid: 'border-danger bg-danger text-white hover:border-danger-ink hover:bg-danger-ink',
    soft: 'border-danger/25 bg-danger-soft/50 text-danger-ink hover:border-danger/50 hover:bg-danger-soft',
  },
  unlock: {
    row: 'border-success/20 bg-success-soft text-success-ink hover:border-success hover:bg-success hover:text-white',
    solid: 'border-success bg-success text-white hover:border-success-ink hover:bg-success-ink',
    soft: 'border-success/30 bg-success-soft/50 text-success-ink hover:border-success/50 hover:bg-success-soft',
  },
  grant: {
    row: 'border-primary/15 bg-primary-soft text-primary hover:border-primary hover:bg-primary hover:text-white',
    solid: 'border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover',
    soft: 'border-primary-soft bg-primary-subtle text-primary hover:border-primary hover:bg-primary-soft',
  },
  revoke: {
    row: 'border-warning/25 bg-warning-soft text-warning-ink hover:border-warning hover:bg-warning hover:text-white',
    solid: 'border-warning bg-warning text-white hover:border-warning-ink hover:bg-warning-ink',
    soft: 'border-warning/30 bg-warning-soft/60 text-warning-ink hover:border-warning/50 hover:bg-warning-soft',
  },
}

function Avatar({ account, large = false, dimmed = false }) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold',
        large ? 'size-[66px] text-[22px] max-sm:size-[54px] max-sm:text-lg' : 'size-9 text-caption',
        avatarTones[account.color],
        dimmed && 'opacity-55 grayscale'
      )}
      aria-hidden="true"
    >
      {account.avatarUrl ? (
        <img src={account.avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        account.initials
      )}
    </span>
  )
}

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption'

function Role({ role, plain = false }) {
  if (plain) {
    return (
      <span className={cx('whitespace-nowrap text-small font-semibold', roleTextTones[role])}>
        {USER_ROLES[role]}
      </span>
    )
  }
  return (
    <span className={cx(pill, 'whitespace-nowrap font-semibold', roleTones[role])}>
      <Icon name={roleIcons[role]} size={13} />
      {USER_ROLES[role]}
    </span>
  )
}

function Status({ status, plain = false }) {
  return (
    <span
      className={cx(
        'whitespace-nowrap font-semibold leading-tight',
        plain ? 'text-small' : pill,
        plain ? statusTextTones[status] : statusTones[status]
      )}
    >
      {USER_STATUSES[status]}
    </span>
  )
}

function ActionButton({
  action,
  account,
  actor,
  expanded = false,
  showIcon = true,
  label,
  onAction,
}) {
  const settings = USER_ACTIONS[action]
  const disabledReason = userActionUnavailable(account, actor, action)
  const shortLabels = { lock: 'Khóa', unlock: 'Mở khóa', grant: 'Cấp Mod', revoke: 'Thu hồi' }

  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-caption font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        actionColors[action].soft,
        focusRing
      )}
      disabled={Boolean(disabledReason)}
      title={disabledReason || settings.label}
      aria-label={`${settings.label} · ${account.username}`}
      onClick={() => onAction(action)}
    >
      {showIcon && <Icon name={settings.icon} size={15} />}
      {label || (expanded ? settings.label : shortLabels[action])}
    </button>
  )
}

function UserActions({
  account,
  actor,
  onAction,
  expanded = false,
  showIcons = true,
  labels,
  roleFirst = false,
}) {
  const statusAction = account.status === 'locked' ? 'unlock' : 'lock'
  const roleAction = account.role === 'moderator' ? 'revoke' : 'grant'
  const actions = roleFirst ? [roleAction, statusAction] : [statusAction, roleAction]

  return (
    <>
      {actions.map((action) => (
        <ActionButton
          key={action}
          action={action}
          account={account}
          actor={actor}
          expanded={expanded}
          showIcon={showIcons}
          label={labels?.[action]}
          onAction={onAction}
        />
      ))}
    </>
  )
}

// Nút icon tròn ở cột thao tác. Thao tác không làm được thì ẩn nhưng giữ chỗ để các hàng thẳng cột
function RowActions({ account, actor, onAction }) {
  const actions = [
    account.status === 'locked' ? 'unlock' : 'lock',
    account.role === 'moderator' ? 'revoke' : 'grant',
  ]
  return actions.map((action) => {
    const settings = USER_ACTIONS[action]
    if (userActionUnavailable(account, actor, action)) {
      return <span key={action} aria-hidden="true" className="size-8 shrink-0" />
    }
    return (
      <span key={action} className="relative inline-flex">
        <button
          type="button"
          aria-label={`${settings.label} · ${account.username}`}
          className={cx(
            'peer inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors',
            actionColors[action].row,
            focusRing
          )}
          onClick={() => onAction(action)}
        >
          <Icon name={settings.icon} size={15} />
        </button>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-full z-20 mb-1.5 translate-y-0.5 rounded-md bg-tone px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-white opacity-0 shadow-card transition duration-100 peer-hover:translate-y-0 peer-hover:opacity-100 peer-focus-visible:translate-y-0 peer-focus-visible:opacity-100"
        >
          {settings.label}
        </span>
      </span>
    )
  })
}

// Tên bộ lọc nằm trong ô ("Vai trò: Tất cả")
function FilterSelect({ label, value, onChange, children }) {
  const prefixRef = useRef(null)
  const [prefixWidth, setPrefixWidth] = useState(0)

  useLayoutEffect(() => {
    const element = prefixRef.current
    if (!element) return undefined
    const measure = () => setPrefixWidth(element.offsetWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <span className="relative block min-w-0">
      <span
        ref={prefixRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 whitespace-nowrap text-small text-ink-muted"
      >
        {label}:
      </span>
      <select
        value={value}
        onChange={onChange}
        aria-label={label}
        style={{ paddingLeft: `calc(0.75rem + ${prefixWidth}px + 0.3rem)` }}
        className="ui-select ui-select-own-icon h-9 w-full cursor-pointer appearance-none truncate rounded-lg border border-line-strong bg-surface pr-9 text-small font-semibold text-ink outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
      >
        {children}
      </select>
      <Icon
        name="next"
        size={14}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rotate-90 text-ink-muted"
      />
    </span>
  )
}

function UserProfileContent({ account, actor, onPreviewAvatar }) {
  const logs = account.recentActions

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 max-sm:gap-3">
        <div className="flex min-w-0 items-center gap-4 max-sm:gap-3">
          {account.avatarUrl ? (
            <button
              type="button"
              className={cx('shrink-0 cursor-zoom-in rounded-full', focusRing)}
              aria-label={`Xem ảnh đại diện của ${account.username}`}
              title="Xem ảnh đại diện"
              onClick={onPreviewAvatar}
            >
              <Avatar account={account} large />
            </button>
          ) : (
            <Avatar account={account} large />
          )}
          <div className="min-w-0">
            <h3 className="text-title font-bold text-ink [overflow-wrap:anywhere]">
              {account.name}
              {isCurrentUser(account, actor) && (
                <span className="ml-2 inline-flex rounded-full bg-primary-soft px-2 py-0.5 align-middle text-caption font-medium text-primary">
                  Bạn
                </span>
              )}
            </h3>
            <p className="mt-2 text-small">
              <Role role={account.role} plain />
              <span className="whitespace-nowrap">
                {' '}
                - <Status status={account.status} plain />
              </span>
            </p>
          </div>
        </div>
        <section
          aria-label="Điểm uy tín"
          className="flex shrink-0 flex-col items-center rounded-xl border border-warning/30 bg-warning-soft/60 px-4 py-3 max-sm:px-3"
        >
          <div className="flex items-center gap-2 text-warning">
            <Icon name="star" size={20} />
            <strong className="text-[28px] leading-tight text-warning-ink">
              {number(account.reputationScore)}
            </strong>
          </div>
          <span className="mt-1 text-caption text-ink-muted">điểm uy tín</span>
        </section>
      </div>

      <h4 className="mb-2 mt-5 text-small font-bold">Thông tin tài khoản</h4>
      <dl className="mb-3">
        {[
          ['Email', account.email],
          ['Ngày tham gia', date(account.createdAt)],
          ['Cập nhật gần nhất', dateTime(account.updatedAt)],
          [
            'Truy cập gần nhất',
            account.lastActiveAt ? dateTime(account.lastActiveAt) : 'Chưa ghi nhận',
          ],
        ].map(([label, value], index) => (
          <div
            key={label}
            className={cx(
              'grid grid-cols-[145px_minmax(0,1fr)] gap-3 py-2.5 text-small max-sm:grid-cols-[110px_minmax(0,1fr)] max-sm:text-caption',
              index < 3 && 'border-b border-line-subtle'
            )}
          >
            <dt className="text-ink-subtle">{label}</dt>
            <dd className="m-0 [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>

      <h4 className="mb-2 mt-5 text-small font-bold">Huy hiệu</h4>
      <div className="flex flex-wrap gap-1.5">
        {account.badges.length ? (
          account.badges.map((badge) => (
            <span
              key={badge.id}
              title={badge.description || badge.name}
              className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success-soft px-2.5 py-1 text-caption text-success-ink"
            >
              <Icon name="star" size={13} />
              {badge.name}
            </span>
          ))
        ) : (
          <p className="text-small text-ink-muted">Chưa có huy hiệu</p>
        )}
      </div>

      <h4 className="mb-2 mt-5 text-small font-bold">Lịch sử</h4>
      {logs.length > 0 ? (
        <ol
          aria-label="Lịch sử tài khoản"
          tabIndex={0}
          className={cx(
            'm-0 max-h-72 list-none divide-y divide-line overflow-y-auto overscroll-contain rounded-lg border border-line p-0',
            focusRing
          )}
        >
          {logs.map((log) => (
            <li key={log.id} className="bg-surface-muted px-3.5 py-3">
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                <strong className="text-caption font-semibold text-ink-secondary">
                  {USER_ACTIONS[log.action]?.label ||
                    (log.action === 'restrict' ? 'Hạn chế tài khoản' : 'Cập nhật tài khoản')}
                </strong>
                <time
                  className="whitespace-nowrap text-[11px] text-ink-muted"
                  dateTime={log.createdAt}
                >
                  {dateTime(log.createdAt)}
                </time>
              </div>
              <small className="mt-1 block text-[11px] text-ink-muted">
                Thực hiện bởi{' '}
                {log.actorRole === 'admin'
                  ? 'Admin'
                  : log.actor?.username
                    ? `@${log.actor.username}`
                    : log.actorRole && log.actorRole !== 'system'
                      ? 'tài khoản không còn tồn tại'
                      : 'hệ thống'}
              </small>
              {['lock', 'grant', 'revoke', 'restrict'].includes(log.action) &&
                log.reason?.trim() && (
                  <p className="mt-2 text-caption leading-relaxed text-ink-muted [overflow-wrap:anywhere]">
                    Lý do: {log.reason}
                  </p>
                )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-small text-ink-muted">Chưa có lịch sử quản lý tài khoản.</p>
      )}
    </>
  )
}

// Chính mình và tài khoản Admin không khóa hay đổi quyền được
const isProtected = (account, actor) => isCurrentUser(account, actor) || account.role === 'admin'

function UserProfile({ account, actor, loading, error, onRetry, onClose, onAction }) {
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false)
  const profileReady = Boolean(account && !loading && !error)
  const protectedAccount = profileReady && isProtected(account, actor)

  return (
    <>
      <Dialog
        title="Hồ sơ người dùng"
        onClose={onClose}
        scrollableContent
        footer={
          <div className="w-full">
            {protectedAccount && (
              <p className="mb-3 flex items-start gap-1.5 text-caption leading-relaxed text-ink-subtle">
                <Icon name="shield" size={14} className="mt-0.5 shrink-0" />
                Tài khoản quản trị được bảo vệ khỏi thao tác khóa và thay đổi quyền tại đây.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {profileReady && !protectedAccount && (
                <UserActions
                  account={account}
                  actor={actor}
                  onAction={onAction}
                  expanded
                  roleFirst
                  showIcons={false}
                  labels={{ lock: 'Khóa', unlock: 'Mở khóa' }}
                />
              )}
              <Button onClick={onClose}>Đóng</Button>
            </div>
          </div>
        }
      >
        {loading ? (
          <p role="status" className="py-8 text-center text-small text-ink-muted">
            Đang tải hồ sơ người dùng…
          </p>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
            <p className="text-small text-danger-ink">{error}</p>
            <Button onClick={onRetry}>Thử lại</Button>
          </div>
        ) : account ? (
          <UserProfileContent
            account={account}
            actor={actor}
            onPreviewAvatar={() => setAvatarPreviewOpen(true)}
          />
        ) : null}
      </Dialog>
      {profileReady && avatarPreviewOpen && account.avatarUrl && (
        <Dialog
          title="Ảnh đại diện"
          size="lg"
          scrollableContent
          onClose={() => setAvatarPreviewOpen(false)}
        >
          <img
            src={account.avatarUrl}
            alt={`Ảnh đại diện của ${account.username}`}
            className="mx-auto max-h-[calc(100dvh-180px)] max-w-full rounded-lg object-contain"
          />
        </Dialog>
      )}
    </>
  )
}

function UserActionDialog({
  account,
  actor,
  action,
  onConfirm,
  onClose,
  error,
  loading,
  onRetry,
  pending,
}) {
  const [reason, setReason] = useState('')
  const [attempted, setAttempted] = useState(false)
  const settings = USER_ACTIONS[action]
  const unavailable = userActionUnavailable(account, actor, action)
  const isStatusAction = ['lock', 'unlock'].includes(action)
  const submitLabel = action === 'lock' ? 'Khóa' : action === 'unlock' ? 'Mở khóa' : settings.label
  const reasonRequired = ['lock', 'grant', 'revoke'].includes(action)
  const invalidReason = attempted && reasonRequired && reason.trim().length < 5

  if (loading || !account) {
    return (
      <Dialog
        title={settings.label}
        onClose={onClose}
        footer={<Button onClick={onClose}>Hủy</Button>}
      >
        {loading ? (
          <p role="status" className="py-8 text-center text-ink-muted">
            Đang tải thông tin tài khoản…
          </p>
        ) : (
          <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
            <p className="text-danger-ink">{error}</p>
            <Button onClick={onRetry}>Thử lại</Button>
          </div>
        )}
      </Dialog>
    )
  }

  const submit = (event) => {
    event.preventDefault()
    if (pending || unavailable) return
    setAttempted(true)
    if (reasonRequired && reason.trim().length < 5) return
    onConfirm(reason)
  }

  return (
    <Dialog
      title={settings.label}
      onClose={onClose}
      scrollableContent
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            Hủy
          </Button>
          <button
            type="submit"
            form="admin-user-action-form"
            className={cx(
              'inline-flex h-9 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border px-3 text-small font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
              actionColors[action].solid,
              focusRing
            )}
            disabled={pending || Boolean(unavailable)}
          >
            {!isStatusAction && <Icon name={settings.icon} size={16} />}
            {pending ? 'Đang xử lý…' : submitLabel}
          </button>
        </>
      }
    >
      <form
        id="admin-user-action-form"
        className="flex flex-col gap-3"
        onSubmit={submit}
        noValidate
      >
        <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-muted p-3.5">
          <Avatar account={account} />
          <div className="min-w-0">
            <strong className="block text-lead text-ink">{account.name}</strong>
            <span className="mt-1 block break-words text-caption text-ink-muted">
              {account.email}
            </span>
          </div>
        </div>
        {settings.description && (
          <p className="my-2 text-small leading-relaxed text-ink-muted">{settings.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg bg-surface-muted p-3 text-small">
          <span className="mr-auto text-caption text-ink-muted">Hiện tại</span>
          {isStatusAction ? (
            <>
              <Status status={account.status} />
              <Icon name="next" size={15} className="text-ink-subtle" />
              {action === 'lock' || account.unlockStatus ? (
                <Status status={action === 'lock' ? 'locked' : account.unlockStatus} />
              ) : (
                <span className="text-ink-muted">Chưa xác định</span>
              )}
            </>
          ) : (
            <>
              <Role role={account.role} />
              <Icon name="next" size={15} className="text-ink-subtle" />
              <Role role={action === 'grant' ? 'moderator' : 'user'} />
            </>
          )}
        </div>
        <label htmlFor="admin-user-reason" className="text-small font-semibold text-ink-secondary">
          Lý do {reasonRequired && <span className="text-danger-ink">*</span>}
        </label>
        <textarea
          id="admin-user-reason"
          rows={4}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          aria-required={reasonRequired}
          aria-invalid={invalidReason}
          disabled={pending}
          className={cx(
            'w-full resize-y rounded-lg border bg-surface px-3 py-2 text-small leading-relaxed text-ink outline-none placeholder:text-ink-subtle focus:border-focus focus:ring-2 focus:ring-focus/20',
            invalidReason ? 'border-danger' : 'border-line-strong'
          )}
          placeholder={
            action === 'lock' ? 'Nhập lý do khóa tài khoản' : 'Ghi chú cho thao tác này…'
          }
        />
        <span className="text-right text-[11px] text-ink-muted">{reason.length}/500</span>
        {invalidReason && (
          <p className="text-caption text-danger-ink" role="alert">
            Vui lòng nhập lý do có ít nhất 5 ký tự.
          </p>
        )}
        {(error || unavailable) && (
          <p className="text-caption text-danger-ink" role="alert">
            {error || unavailable}
          </p>
        )}
      </form>
    </Dialog>
  )
}

export default function Users() {
  const pageSize = useBackofficePageSize()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const linkedUserId = searchParams.get('user')
  const focusKey = linkedUserId ? `${location.key}:${linkedUserId}` : null
  const handledFocus = useRef(null)
  const [rowFocus, setRowFocus] = useState({ key: null, id: null, missing: false })
  const { user } = useAuth()
  const actor = user
  const [listState, setListState] = useState({ key: null, items: [], error: '' })
  const [retryCount, setRetryCount] = useState(0)
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  // Tài khoản vừa được thao tác, tô sáng dòng trong lúc thông báo còn hiện
  const [actedUserId, setActedUserId] = useState(null)
  const [exportError, setExportError] = useState('')
  const [csvExporting, setCsvExporting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionPending, setActionPending] = useState(false)
  const actionInFlight = useRef(false)
  const [profileState, setProfileState] = useState({ key: null, account: null, error: '' })
  const [profileVersion, setProfileVersion] = useState(0)
  const {
    filters,
    setFilter,
    resetFilters,
    setPage,
    currentPage: paginatedPage,
  } = usePaginatedFilter({
    items: listState.items,
    initialFilters: USER_FILTERS,
    filterFn: identityFilter,
    pageSize,
  })
  const requestFilters = useMemo(
    () => ({
      query: debouncedQuery,
      role: filters.role,
      status: filters.status,
      sort: filters.sort,
    }),
    [debouncedQuery, filters.role, filters.status, filters.sort]
  )
  const requestKey = JSON.stringify([requestFilters, retryCount, focusKey])
  const listIsCurrent = listState.key === requestKey
  const queryDebouncing = filters.query.trim() !== debouncedQuery
  const loading = queryDebouncing || !listIsCurrent
  const listError = !loading ? listState.error : ''
  const users = loading || listError ? [] : listState.items
  const filtered = users
  const linkedRowId = rowFocus.key === focusKey ? rowFocus.id : null
  const focusedIndex = users.findIndex((account) => account.id === linkedRowId)
  const focusedPage = focusedIndex >= 0 ? Math.floor(focusedIndex / pageSize) + 1 : null
  const finishHighlight = useCallback(() => {
    if (focusedPage != null) setPage(focusedPage)
  }, [focusedPage, setPage])
  const {
    rootClassName: stickyRootClassName,
    rootStyle: stickyRootStyle,
    toolbarRef,
    toolbarClassName,
    toolbarHidden,
    revealToolbar,
  } = useStickyToolbar()
  // Bộ lọc đang bật, cho nhãn "Đang lọc" và số trên nút đặt lại
  const activeFilters = activeFilterLabels(filters, USER_FILTERS, {
    role: (value) => USER_ROLES[value],
    status: (value) => USER_STATUSES[value],
    sort: () => '',
  })
  const highlight = useLinkedHighlight(focusKey, {
    enabled: focusedPage != null,
    onExpire: finishHighlight,
  })
  const focusedUserId = highlight.active ? linkedRowId : null
  const currentPage = highlight.active ? focusedPage : paginatedPage
  const missing =
    searchParams.get('missing') === '1' || (rowFocus.key === focusKey && rowFocus.missing)
  const visible = users.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const profileId = modal?.id || null
  const profileKey = profileId ? JSON.stringify([profileId, profileVersion]) : null
  const profileIsCurrent = profileState.key === profileKey
  const profileAccount = profileIsCurrent ? profileState.account : null
  const profileLoading = Boolean(profileId && !profileIsCurrent)
  const profileError = profileIsCurrent ? profileState.error : ''

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(filters.query.trim()), 300)
    return () => window.clearTimeout(timeout)
  }, [filters.query])

  useEffect(() => {
    if (queryDebouncing) return undefined
    let active = true
    listAdminUsers(requestFilters)
      .then((data) => {
        if (!active) return
        setListState({ key: requestKey, ...data, error: '' })
        if (focusKey && handledFocus.current !== focusKey) {
          handledFocus.current = focusKey
          const found = data.items.some((account) => account.id === linkedUserId)
          setRowFocus({ key: focusKey, id: found ? linkedUserId : null, missing: !found })
        }
      })
      .catch((error) => {
        if (active) {
          setListState((previous) => ({
            ...previous,
            key: requestKey,
            items: [],
            error: error.message,
          }))
        }
      })
    return () => {
      active = false
    }
  }, [queryDebouncing, requestFilters, requestKey, focusKey, linkedUserId])

  useEffect(() => {
    if (!profileId) return undefined
    let active = true
    getAdminUser(profileId)
      .then((account) => {
        if (active) setProfileState({ key: profileKey, account, error: '' })
      })
      .catch((error) => {
        if (active)
          setProfileState({
            key: profileKey,
            account: null,
            error: [404, 422].includes(error.status)
              ? 'Đối tượng không còn tồn tại.'
              : error.message,
          })
      })
    return () => {
      active = false
    }
  }, [profileId, profileKey])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => {
      setNotice('')
      setActedUserId(null)
    }, 3000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const changeFilter = (key, value) => {
    setRowFocus({ key: focusKey, id: null, missing: false })
    setFilter(key, value)
    setNotice('')
    setExportError('')
    scrollPageToTop()
  }

  const changePage = (page) => {
    setRowFocus({ key: focusKey, id: null, missing: false })
    setPage(page)
  }

  const resetFiltersAndNotice = () => {
    setRowFocus({ key: focusKey, id: null, missing: false })
    resetFilters()
    setRetryCount((previous) => previous + 1)
    setNotice('')
    setExportError('')
    scrollPageToTop()
  }

  const exportUsers = async () => {
    if (!filtered.length || csvExporting) return
    setCsvExporting(true)
    setExportError('')
    try {
      await downloadAdminUsersCsv(requestFilters)
      setNotice(`Đã tải CSV của ${number(filtered.length)} tài khoản.`)
    } catch (error) {
      setExportError(error.message || 'Không thể xuất danh sách tài khoản.')
    } finally {
      setCsvExporting(false)
    }
  }

  const openProfile = (id) => {
    setActionError('')
    setProfileVersion((previous) => previous + 1)
    setModal({ kind: 'profile', id })
  }

  const openAction = (id, action, fromProfile = false) => {
    setActionError('')
    setProfileVersion((previous) => previous + 1)
    setModal({ kind: 'action', id, action, fromProfile })
  }

  const closeAction = () => {
    if (actionInFlight.current) return
    setActionError('')
    setModal(modal?.fromProfile ? { kind: 'profile', id: modal.id } : null)
  }

  const confirmAction = async (reason) => {
    if (actionInFlight.current || !profileAccount || modal?.kind !== 'action') return
    actionInFlight.current = true
    setActionPending(true)
    setActionError('')
    const { id, action, fromProfile } = modal
    try {
      const account = await applyAdminUserAction(id, action, reason)
      setProfileState({ key: profileKey, account, error: '' })
      setRetryCount((previous) => previous + 1)
      setNotice(`${completedActions[action]} ${account.username}.`)
      setActedUserId(id)
      setModal(fromProfile ? { kind: 'profile', id } : null)
    } catch (error) {
      setActionError(error.fieldErrors?.reason || error.message)
    } finally {
      actionInFlight.current = false
      setActionPending(false)
    }
  }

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
        onClear={resetFiltersAndNotice}
      />
      <div ref={toolbarRef} className={toolbarClassName}>
        <section
          className="grid grid-cols-[minmax(220px,1.6fr)_minmax(150px,1fr)_minmax(170px,1fr)_minmax(200px,1.1fr)_auto] items-center gap-x-3 gap-y-2.5 max-xl:grid-cols-3 max-sm:grid-cols-2 max-sm:gap-x-2.5"
          aria-label="Bộ lọc người dùng"
        >
          <div className="min-w-0 max-xl:col-span-2 max-sm:col-span-2">
            <span className="relative block">
              <Icon
                name="search"
                size={18}
                className="pointer-events-none absolute left-3 top-2.5 text-ink-subtle"
              />
              <input
                type="search"
                maxLength={100}
                value={filters.query}
                onChange={(event) => changeFilter('query', event.target.value)}
                placeholder="Tìm username hoặc email"
                aria-label="Tìm kiếm"
                className="h-9 w-full rounded-lg border border-line-strong bg-surface pl-[38px] pr-3 text-small font-normal text-ink outline-none placeholder:text-ink-subtle focus:border-focus focus:ring-2 focus:ring-focus/20"
              />
            </span>
          </div>
          <FilterSelect
            label="Vai trò"
            value={filters.role}
            onChange={(event) => changeFilter('role', event.target.value)}
          >
            <option value="">Tất cả</option>
            {Object.entries(USER_ROLES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Trạng thái"
            value={filters.status}
            onChange={(event) => changeFilter('status', event.target.value)}
          >
            <option value="">Tất cả</option>
            {Object.entries(USER_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Sắp xếp"
            value={filters.sort}
            onChange={(event) => changeFilter('sort', event.target.value)}
          >
            <option value="newest">Tham gia gần nhất</option>
            <option value="reputation-desc">Uy tín cao nhất</option>
            <option value="reputation-asc">Uy tín thấp nhất</option>
            <option value="name">Tên A – Z</option>
          </FilterSelect>
          <div className="flex items-center gap-2 max-xl:col-span-3 max-xl:justify-end max-sm:col-span-2">
            <ResetFiltersButton
              label="Đặt lại bộ lọc người dùng"
              count={activeFilters.length + (filters.sort !== USER_FILTERS.sort ? 1 : 0)}
              onClick={resetFiltersAndNotice}
            />
            <Button onClick={exportUsers} disabled={loading || csvExporting || !filtered.length}>
              {csvExporting ? (
                'Đang xuất…'
              ) : (
                <>
                  <Icon name="download" size={16} />
                  Xuất CSV
                </>
              )}
            </Button>
          </div>
        </section>

        {exportError && (
          <p
            className="mt-3 rounded-lg border border-danger-soft bg-danger-soft px-3 py-2 text-caption text-danger-ink"
            role="alert"
          >
            Không thể xuất CSV. {exportError}
          </p>
        )}

        {/* Tổng số và phân trang chung một hàng phía trên bảng */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-small text-ink-muted" aria-live="polite">
            {loading ? (
              'Đang tải danh sách người dùng…'
            ) : (
              <>
                Hiển thị {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–
                {Math.min(currentPage * pageSize, filtered.length)} trong số {filtered.length} tài
                khoản
              </>
            )}
          </p>
          {!loading && !listError && (
            <Pagination
              page={currentPage}
              total={filtered.length}
              pageSize={pageSize}
              onChange={changePage}
              noun="tài khoản"
              showSummary={false}
              compact
              scrollToTop
            />
          )}
        </div>
      </div>

      {/* Thông báo nổi ở cuối màn hình nên không đẩy bảng xuống, tự tắt sau 3 giây */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-70 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-tone py-2 pr-2 pl-4 text-caption font-medium text-white shadow-dialog"
        >
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-success text-white">
            <Icon name="check" size={13} />
          </span>
          <span className="min-w-0">{notice}</span>
          <button
            type="button"
            aria-label="Đóng thông báo"
            className={cx(
              'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white',
              focusRing
            )}
            onClick={() => setNotice('')}
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      )}

      <DataTable
        variant="admin"
        caption="Người dùng, vai trò, trạng thái, ngày tham gia và thao tác"
        ariaLabel="Bảng người dùng"
        minWidth="table-fixed"
        columns={[
          ['Tài khoản', 'w-[33%]'],
          ['Vai trò', 'w-[15%]'],
          ['Trạng thái', 'w-[14%]'],
          ['Uy tín', 'w-[11%]'],
          ['Ngày tham gia', 'w-[14%]'],
          ['Thao tác', 'w-[13%]', 'text-right !pr-4'],
        ]}
        empty={
          (loading || listError || !filtered.length) && (
            <div
              className="flex flex-col items-center px-5 py-14 text-center text-ink-subtle"
              role={loading ? 'status' : listError ? 'alert' : undefined}
            >
              <Icon name="users" size={36} />
              <h3 className="mb-2 mt-4 text-lead font-semibold text-ink">
                {loading
                  ? 'Đang tải danh sách người dùng…'
                  : listError
                    ? 'Không tải được danh sách người dùng'
                    : 'Không tìm thấy tài khoản phù hợp'}
              </h3>
              {!loading && (
                <>
                  <p className="mb-4 text-caption">
                    {listError || 'Thử tìm theo tên, email hoặc thay đổi bộ lọc.'}
                  </p>
                  <Button
                    onClick={
                      listError
                        ? () => setRetryCount((previous) => previous + 1)
                        : resetFiltersAndNotice
                    }
                  >
                    {listError ? 'Thử lại' : 'Xóa bộ lọc'}
                  </Button>
                </>
              )}
            </div>
          )
        }
      >
        {visible.map((account) => (
          <tr
            key={account.id}
            ref={account.id === focusedUserId ? highlight.targetRef : null}
            data-highlighted={account.id === focusedUserId || undefined}
            onClick={(event) => {
              if (event.target.closest('button, a, input, select')) return
              if (window.getSelection()?.toString()) return
              openProfile(account.id)
            }}
            className={cx(
              'transition-colors duration-500',
              account.id === focusedUserId
                ? linkedHighlight
                : account.id === actedUserId && notice
                  ? 'bg-success-soft/70'
                  : 'hover:bg-primary-faint',
              'cursor-pointer'
            )}
          >
            <td className="border-b border-line-subtle px-2.5 py-2">
              <div className="flex items-center gap-3">
                <Avatar account={account} dimmed={account.status === 'locked'} />
                <div className="min-w-0">
                  <button
                    type="button"
                    title="Xem hồ sơ người dùng"
                    className={cx(
                      'inline text-left text-small font-semibold leading-snug text-ink enabled:hover:text-primary enabled:hover:underline disabled:cursor-default',
                      focusRing
                    )}
                    onClick={() => openProfile(account.id)}
                  >
                    {account.name}
                  </button>
                  {isCurrentUser(account, actor) && (
                    <span className="ml-1.5 rounded-full bg-primary-soft px-2 py-0.5 text-caption font-medium text-primary">
                      Bạn
                    </span>
                  )}
                  <span
                    className="mt-0.5 block truncate text-caption text-ink-muted"
                    title={account.email}
                  >
                    {account.email}
                  </span>
                </div>
              </div>
            </td>
            <td className="border-b border-line-subtle px-2.5 py-2">
              <Role role={account.role} />
            </td>
            <td className="border-b border-line-subtle px-2.5 py-2">
              <Status status={account.status} />
            </td>
            <td className="border-b border-line-subtle px-2.5 py-2">
              <span
                className="inline-flex items-center gap-1 text-small font-semibold text-ink-secondary tabular-nums"
                title={`${number(account.reputationScore ?? 0)} điểm uy tín`}
              >
                <Icon name="star" size={14} className="text-warning" />
                {number(account.reputationScore ?? 0)}
              </span>
            </td>
            <td className="border-b border-line-subtle px-2.5 py-2 text-small text-ink-secondary">
              <time dateTime={account.createdAt}>{date(account.createdAt)}</time>
            </td>
            <td className="border-b border-line-subtle py-2 pr-4 pl-1.5">
              <div className="flex min-w-0 flex-nowrap items-center justify-end gap-2">
                {isProtected(account, actor) ? (
                  <span
                    className="inline-flex items-center gap-1 text-caption font-medium text-ink-muted"
                    title={userActionUnavailable(account, actor, 'lock')}
                  >
                    <Icon name="shield" size={14} />
                    Được bảo vệ
                  </span>
                ) : (
                  <RowActions
                    account={account}
                    actor={actor}
                    onAction={(action) => openAction(account.id, action)}
                  />
                )}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      {!loading && !listError && filtered.length > 0 && (
        <div className="mt-3 flex justify-end">
          <Pagination
            page={currentPage}
            total={filtered.length}
            pageSize={pageSize}
            onChange={changePage}
            noun="tài khoản"
            showSummary={false}
            compact
            scrollToTop
            label="Phân trang cuối bảng"
          />
        </div>
      )}

      {modal?.kind === 'profile' && (
        <UserProfile
          account={profileAccount}
          actor={actor}
          loading={profileLoading}
          error={profileError}
          onRetry={() => setProfileVersion((previous) => previous + 1)}
          onClose={() => setModal(null)}
          onAction={(action) => openAction(modal.id, action, true)}
        />
      )}
      {modal?.kind === 'action' && (
        <UserActionDialog
          key={`${modal.id}-${modal.action}-${profileVersion}`}
          account={profileAccount}
          actor={actor}
          action={modal.action}
          onConfirm={confirmAction}
          onClose={closeAction}
          error={profileError || actionError}
          loading={profileLoading}
          onRetry={() => setProfileVersion((previous) => previous + 1)}
          pending={actionPending}
        />
      )}
    </div>
  )
}
