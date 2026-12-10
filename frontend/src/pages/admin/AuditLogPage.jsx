import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { downloadAuditLogsCsv, listAuditLogs } from '../../api/auditLogs'
import Badge from '../../components/backoffice/Badge'
import Button from '../../components/backoffice/Button'
import DataTable, { cell } from '../../components/backoffice/DataTable'
import DateRange from '../../components/backoffice/DateRange'
import EmptyState from '../../components/backoffice/EmptyState'
import { FilterSearch, FilterSelect } from '../../components/backoffice/InlineFilterControls'
import Icon from '../../components/common/Icon'
import Pagination from '../../components/backoffice/Pagination'
import UserAvatar from '../../components/backoffice/UserAvatar'
import { cx, roleTextTones } from '../../components/backoffice/classes'
import useStickyToolbar, {
  activeFilterLabels,
  scrollPageToTop,
} from '../../components/backoffice/stickyToolbar'
import ActiveFiltersBadge from '../../components/backoffice/ActiveFiltersBadge'
import ResetFiltersButton from '../../components/backoffice/ResetFiltersButton'
import useBackofficePageSize from '../../hooks/useBackofficePageSize'
import useStoredFilters from '../../hooks/useStoredFilters'
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  AUDIT_FILTERS,
  AUDIT_ROLES,
  auditActionTone,
  auditActorName,
  auditDestination,
  auditDetail,
  auditEntityLabel,
  auditObjectCode,
  auditReason,
  formatAuditDate,
} from '../../lib/admin/audit'

const actionIcons = {
  lock: 'lock',
  unlock: 'unlock',
  hide: 'eyeOff',
  unhide: 'eyeCheck',
  revoke: 'lock',
  grant: 'check',
  approve: 'check',
  reject: 'close',
  restrict: 'warning',
  warn: 'warning',
  initialize: 'settings',
  create: 'compose',
  delete: 'trash',
}

function AuditDetails({ log }) {
  const destination = auditDestination(log)
  return (
    <>
      <span className="text-small font-semibold leading-relaxed text-ink">{auditDetail(log)}</span>
      {auditReason(log) && (
        <span className="mt-1 block text-caption leading-relaxed text-ink-muted">
          Lý do: {auditReason(log)}
        </span>
      )}
      {destination && (
        <Link
          to={destination.to}
          state={destination.state}
          className="mt-2 block w-fit rounded text-caption text-primary underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {destination.label}
        </Link>
      )}
    </>
  )
}

export default function AuditLog() {
  const fallbackPageSize = useBackofficePageSize()
  const [filters, setFilters] = useStoredFilters(AUDIT_FILTERS)
  const [page, setPage] = useState(1)
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [csvExporting, setCsvExporting] = useState(false)
  const [csvNotice, setCsvNotice] = useState('')
  const [csvError, setCsvError] = useState('')
  const [result, setResult] = useState({ key: null, data: null, error: '', fieldErrors: {} })
  const pending = useRef(null)
  const requestFilters = useMemo(
    () => ({
      query: debouncedQuery,
      actorRole: filters.actorRole,
      action: filters.action,
      entityType: filters.entityType,
      from: filters.from,
      to: filters.to,
      page,
    }),
    [
      debouncedQuery,
      filters.actorRole,
      filters.action,
      filters.entityType,
      filters.from,
      filters.to,
      page,
    ]
  )
  const requestKey = JSON.stringify([requestFilters, retryCount])
  const queryDebouncing = filters.query.trim() !== debouncedQuery
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to)
  const current = result.key === requestKey && !queryDebouncing && !invalidRange
  const loading = !invalidRange && (queryDebouncing || !current)
  const error = current ? result.error : ''
  const fieldErrors = current ? result.fieldErrors : {}
  const data = current && !error ? result.data : null
  const logs = data?.items || []
  const pageSize = data?.pageSize ?? fallbackPageSize
  const currentPage = data?.page ?? page

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(filters.query.trim()), 300)
    return () => window.clearTimeout(timeout)
  }, [filters.query])

  useEffect(() => {
    if (!csvNotice) return undefined
    const timeout = window.setTimeout(() => setCsvNotice(''), 3000)
    return () => window.clearTimeout(timeout)
  }, [csvNotice])

  useEffect(() => {
    if (queryDebouncing || invalidRange) return undefined
    let active = true
    if (pending.current?.key !== requestKey)
      pending.current = { key: requestKey, promise: listAuditLogs(requestFilters) }
    pending.current.promise.then(
      (data) => {
        if (active) setResult({ key: requestKey, data, error: '', fieldErrors: {} })
      },
      (error) => {
        if (active)
          setResult({
            key: requestKey,
            data: null,
            error: error.message,
            fieldErrors: error.fieldErrors || {},
          })
      }
    )
    return () => {
      active = false
    }
  }, [requestFilters, requestKey, queryDebouncing, invalidRange])

  const changeFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
    setCsvNotice('')
    setCsvError('')
    if (key === 'query' && !value.trim()) setDebouncedQuery('')
    scrollPageToTop()
  }

  const resetFilters = () => {
    setFilters(AUDIT_FILTERS)
    setDebouncedQuery('')
    setPage(1)
    setRetryCount((count) => count + 1)
    setCsvNotice('')
    setCsvError('')
    scrollPageToTop()
  }

  const exportLogs = async () => {
    if (!data?.total || csvExporting) return
    setCsvExporting(true)
    setCsvError('')
    try {
      await downloadAuditLogsCsv(requestFilters)
      setCsvNotice('Đã tải CSV nhật ký thao tác.')
    } catch (error) {
      setCsvError(error.message || 'Không thể xuất nhật ký thao tác.')
    } finally {
      setCsvExporting(false)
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
  const activeFilters = activeFilterLabels(filters, AUDIT_FILTERS, {
    actorRole: (value) => AUDIT_ROLES[value],
    action: (value) => AUDIT_ACTIONS[value],
    entityType: (value) => AUDIT_ENTITY_TYPES[value],
  })

  return (
    <div
      className={`px-6 pt-2 pb-5 text-small text-ink max-xl:px-5 max-sm:px-4 max-sm:pb-4 ${stickyRootClassName}`}
      style={stickyRootStyle}
    >
      <ActiveFiltersBadge
        visible={toolbarHidden}
        items={activeFilters}
        onReveal={revealToolbar}
        onClear={resetFilters}
      />
      <div ref={toolbarRef} className={toolbarClassName}>
        <section
          aria-label="Bộ lọc nhật ký thao tác"
          className="@container flex flex-col gap-y-2.5"
        >
          {/* Cùng kiểu thanh lọc với trang bài đăng: tìm kiếm và các ô chọn một hàng, thời gian hàng dưới */}
          <div className="grid grid-cols-1 gap-x-2 gap-y-2.5 @md:grid-cols-2 @3xl:flex @3xl:flex-wrap">
            <FilterSearch
              value={filters.query}
              onChange={(event) => changeFilter('query', event.target.value)}
              placeholder="Tên hoặc nội dung thao tác…"
              fluid
            />
            <FilterSelect
              label="Vai trò"
              value={filters.actorRole}
              onChange={(event) => changeFilter('actorRole', event.target.value)}
              fluid
            >
              <option value="">Tất cả</option>
              {Object.entries(AUDIT_ROLES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect
              label="Hành động"
              value={filters.action}
              onChange={(event) => changeFilter('action', event.target.value)}
              fluid
            >
              <option value="">Tất cả</option>
              {Object.entries(AUDIT_ACTIONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect
              label="Đối tượng"
              value={filters.entityType}
              onChange={(event) => changeFilter('entityType', event.target.value)}
              fluid
            >
              <option value="">Tất cả</option>
              {Object.entries(AUDIT_ENTITY_TYPES).map(([value, label]) => (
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
                label="Đặt lại bộ lọc nhật ký"
                count={activeFilters.length}
                onClick={resetFilters}
                className="shadow-md"
              />
              <Button
                className="shadow-md"
                onClick={exportLogs}
                disabled={loading || csvExporting || !data?.total}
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

        {csvError && (
          <p
            className="my-3 rounded-lg border border-danger-soft bg-danger-soft px-3 py-2 text-caption text-danger-ink"
            role="alert"
          >
            Không thể xuất CSV. {csvError}
          </p>
        )}
        {csvNotice && (
          <p
            className="my-3 rounded-lg border border-[#acd8c4] bg-[#edf9f2] px-3 py-2 text-caption text-[#287c5e]"
            role="status"
          >
            {csvNotice}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="my-4 flex flex-wrap items-center gap-3 rounded-lg border border-danger-soft bg-danger-soft p-3 text-small text-danger-ink"
          >
            <p className="min-w-0 flex-1">
              Không tải được nhật ký thao tác. {error}{' '}
              {/* Ô lọc gọn không có chỗ báo lỗi riêng nên lỗi từng ô gom vào đây */}
              {Object.values(fieldErrors).filter(Boolean).join(' ')}
            </p>
            <Button onClick={() => setRetryCount((count) => count + 1)}>Thử lại</Button>
          </div>
        )}
        {/* Tổng số và phân trang chung một hàng phía trên bảng */}
        {data && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-small text-ink-muted" aria-live="polite">
              Hiển thị {data.total ? (currentPage - 1) * pageSize + 1 : 0}–
              {Math.min(currentPage * pageSize, data.total)} trong số {data.total} bản ghi
            </p>
            <Pagination
              page={currentPage}
              total={data.total}
              pageSize={pageSize}
              onChange={setPage}
              noun="bản ghi"
              showSummary={false}
              compact
              scrollToTop
            />
          </div>
        )}
      </div>

      <div className="mt-3" aria-busy={loading}>
        <DataTable
          caption="Nhật ký thao tác của Admin và Moderator"
          ariaLabel="Bảng nhật ký thao tác, cuộn ngang để xem thêm"
          minWidth="min-w-[900px]"
          variant="admin"
          columns={[
            ['Thời gian', 'w-[17%]'],
            ['Người thực hiện', 'w-[17%]'],
            ['Hành động', 'w-[19%]'],
            ['Đối tượng', 'w-[23%]'],
            ['Chi tiết', 'w-[24%]'],
          ]}
          empty={
            loading ? (
              <p role="status" className="px-4 py-8 text-center text-small text-ink-muted">
                Đang tải nhật ký thao tác…
              </p>
            ) : (
              !error &&
              !invalidRange &&
              !logs.length && (
                <div className="pb-8 text-center">
                  <EmptyState
                    icon="history"
                    title="Không có bản ghi phù hợp"
                    description="Thay đổi bộ lọc để xem các thao tác khác."
                  />
                  <Button onClick={resetFilters}>Xóa bộ lọc</Button>
                </div>
              )
            )
          }
        >
          {logs.map((log) => (
            <tr key={log.id} className="transition-colors duration-150 hover:bg-[#edf4fc]">
              <td className={cell}>
                <time dateTime={log.createdAt} className="text-caption text-ink-secondary">
                  {formatAuditDate(log.createdAt)}
                </time>
              </td>
              <td className={cell}>
                <span className="flex min-w-0 items-center gap-2">
                  {log.actorRole === 'system' ? (
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-ink-muted ring-1 ring-line"
                    >
                      <Icon name="settings" size={14} />
                    </span>
                  ) : (
                    <UserAvatar
                      username={auditActorName(log)}
                      avatarUrl={log.actor?.avatarUrl}
                      size={28}
                    />
                  )}
                  {/* Tên tô màu theo vai trò, cùng màu thẻ vai trò ở trang người dùng */}
                  <span
                    className={cx(
                      'truncate text-small font-semibold',
                      roleTextTones[log.actorRole] || 'text-ink-secondary'
                    )}
                  >
                    {auditActorName(log)}
                  </span>
                </span>
              </td>
              <td className={cell}>
                <Badge tone={auditActionTone(log.action)}>
                  <Icon
                    name={actionIcons[log.action] || 'history'}
                    size={13}
                    className="shrink-0"
                  />
                  {AUDIT_ACTIONS[log.action] || log.action}
                </Badge>
              </td>
              <td className={cell}>
                <div className="flex flex-col gap-1 text-small text-ink-secondary">
                  <span className="font-semibold text-ink">{auditEntityLabel(log)}</span>
                  {log.entityType === 'Category' &&
                    log.detail?.entityName &&
                    log.detail.entityName !== auditEntityLabel(log) && (
                      <span className="text-caption text-ink-muted">{log.detail.entityName}</span>
                    )}
                  {!['Category', 'SystemConfig', 'QuickReply'].includes(log.entityType) &&
                    auditObjectCode(log) && (
                      <span className="text-caption text-ink-muted">{auditObjectCode(log)}</span>
                    )}
                </div>
              </td>
              <td className={cell}>
                <AuditDetails log={log} />
              </td>
            </tr>
          ))}
        </DataTable>
        {data && data.total > 0 && (
          <div className="mt-3 flex justify-end">
            <Pagination
              page={currentPage}
              total={data.total}
              pageSize={pageSize}
              onChange={setPage}
              noun="bản ghi"
              showSummary={false}
              compact
              scrollToTop
              label="Phân trang cuối bảng"
            />
          </div>
        )}
      </div>
    </div>
  )
}
