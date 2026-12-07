import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../common/Icon'
import Logo from '../common/Logo'
import IconButton from './IconButton'
import { cx, focusRing } from './classes'
import { HeaderSlotContext } from './headerSlot'

export default function BackofficeLayout({
  basePath,
  tone = 'admin',
  navigation,
  activeFallbackPath,
  sidebarLabel,
  brandLabel,
  brandAriaLabel,
  pendingPath,
  pendingCount = 0,
  pendingCounts = {},
  outletContext,
}) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // Màn hình lớn: sidebar luôn thu gọn, bung đè lên nội dung khi rê chuột vào hoặc
  // khi dùng bàn phím di chuyển vào menu
  const [hovered, setHovered] = useState(false)
  const [keyboardInside, setKeyboardInside] = useState(false)
  // Chỗ trên thanh tiêu đề cho trang con gắn nội dung (nhãn Đang lọc)
  const [headerSlot, setHeaderSlot] = useState(null)
  const collapsed = !hovered && !keyboardInside
  // Lấy ngày một lần lúc mở trang để render thuần
  const [today] = useState(() => new Date())

  const sidebarId = `${basePath.slice(1).replaceAll('/', '-') || 'backoffice'}-sidebar`
  const currentPath = pathname.replace(/\/$/, '')
  const active =
    navigation.find((item) => currentPath === `${basePath}${item.path}`) ||
    navigation.find((item) => item.path === activeFallbackPath) ||
    navigation[0]
  const closeSidebar = () => setSidebarOpen(false)
  const homeHref = '/'

  const navigateFromSidebar = (event, to) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    const guard = outletContext?.requestSettingsNavigation
    if (
      currentPath !== to &&
      guard &&
      !guard(() => {
        closeSidebar()
        navigate(to)
      })
    ) {
      event.preventDefault()
      return
    }
    closeSidebar()
  }

  return (
    <div
      data-backoffice-tone={tone}
      className={cx(
        'flex min-h-dvh w-full bg-canvas font-sans text-small text-ink',
        '[--radius-md:0.5rem] [--radius-lg:0.75rem] [--radius-xl:1rem] [--radius-2xl:1.25rem]',
        'lg:[--sticky-offset:3rem]'
      )}
    >
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          className="fixed inset-0 z-59 cursor-pointer bg-sidebar/50 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Giữ chỗ bằng bề rộng thanh thu gọn, sidebar bung ra thì đè lên nội dung chứ không đẩy */}
      <div aria-hidden="true" className="hidden w-18 shrink-0 lg:block" />

      {/* Logo, icon menu và avatar canh cùng một tâm 36px, nên khi bung ra chỉ chữ hiện thêm,
          icon đứng yên */}
      <aside
        id={sidebarId}
        className={cx(
          'backoffice-sidebar fixed inset-y-0 left-0 z-60 flex h-dvh w-60 shrink-0 flex-col overflow-x-hidden overflow-y-auto px-3 pt-5 pb-4 text-white transition-[width,transform,visibility] duration-200 lg:visible lg:z-50 lg:translate-x-0',
          sidebarOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
          collapsed ? 'lg:w-18' : 'lg:w-55'
        )}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={(event) => {
          // Bấm chuột cũng đưa focus vào link, chỉ bung khi focus đến từ bàn phím
          if (event.target.matches(':focus-visible')) setKeyboardInside(true)
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardInside(false)
        }}
      >
        {/* Cùng cỡ logo và chữ với header trang người dùng */}
        <NavLink
          to={homeHref}
          aria-label={brandAriaLabel}
          className={cx(
            'mb-6 flex min-w-0 items-center gap-2.5 rounded-lg pl-2.25 text-title font-bold tracking-tight whitespace-nowrap text-white',
            focusRing
          )}
          onClick={(event) => navigateFromSidebar(event, homeHref)}
        >
          <Logo size={30} animated />
          <span className={cx('truncate', collapsed && 'lg:hidden')}>{brandLabel}</span>
        </NavLink>

        <nav aria-label={sidebarLabel} className="flex min-h-0 flex-1 flex-col gap-1">
          {navigation.map((item) => {
            const count = pendingCounts[item.path] ?? (item.path === pendingPath ? pendingCount : 0)
            const countLabel =
              item.path === '/review'
                ? `${count} bài chờ duyệt`
                : `${count} ${item.path === '/messages' ? 'tin nhắn' : 'thông báo'} chưa đọc`
            return (
              <NavLink
                key={item.path}
                to={`${basePath}${item.path}`}
                end
                aria-label={count > 0 ? `${item.label}, ${countLabel}` : item.label}
                title={item.label}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 rounded-lg border-l-3 px-3 py-2.75 text-caption font-semibold transition-colors',
                    isActive
                      ? 'border-transparent bg-white text-primary shadow-[0_6px_16px_-6px_rgb(4_16_40/0.6)]'
                      : 'border-transparent text-sidebar-ink hover:bg-white/12 hover:text-white',
                    focusRing
                  )
                }
                onClick={(event) => navigateFromSidebar(event, `${basePath}${item.path}`)}
              >
                <span className="relative shrink-0">
                  <Icon name={item.icon} />
                  {/* Thu gọn thì số dời lên góc icon. Số đã có trong aria-label */}
                  {collapsed && count > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 -right-2.5 hidden h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] leading-none font-bold text-white lg:grid"
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </span>
                <span className={cx('min-w-0 truncate', collapsed && 'lg:hidden')}>
                  {item.label}
                </span>
                {count > 0 && (
                  <span
                    className={cx(
                      'ml-auto grid size-5 shrink-0 place-items-center rounded-full bg-danger text-[10px] leading-none font-bold text-white',
                      collapsed && 'lg:hidden'
                    )}
                  >
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-4 flex items-center gap-2.5 border-t border-white/20 px-2 pt-4">
          <div className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-caption font-bold ring-1 ring-white/40">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="size-full object-cover" />
            ) : (
              (user?.username || 'AD').slice(0, 2).toUpperCase()
            )}
          </div>
          <strong className={cx('min-w-0 flex-1 truncate text-caption', collapsed && 'lg:hidden')}>
            {user?.username || 'admin'}
          </strong>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex min-h-12 items-center gap-3 border-b border-line bg-linear-to-r from-surface to-surface-muted px-6 py-1.5 max-xl:px-5 max-sm:gap-2.5 max-sm:px-4">
          <IconButton
            icon="menu"
            label="Mở menu điều hướng"
            bordered
            aria-controls={sidebarId}
            aria-expanded={sidebarOpen}
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          />
          <div className="flex items-center gap-3 max-lg:gap-2">
            <span className="rounded-lg bg-primary-soft p-1.5 text-primary">
              <Icon name={active.icon} size={18} />
            </span>
            <h1 className="text-lead font-bold tracking-wide text-ink uppercase max-lg:text-small">
              {active.label}
            </h1>
          </div>
          <div ref={setHeaderSlot} className="flex min-w-0 flex-1 items-center" />
          <div className="ml-auto flex items-center gap-2 text-caption text-ink-muted max-sm:hidden">
            <Icon name="calendar" size={16} />
            <time dateTime={today.toLocaleDateString('en-CA')}>
              {today.toLocaleDateString('vi-VN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </time>
          </div>
        </header>
        <main className="pb-7">
          {outletContext?.settingsError && (
            <div
              role="alert"
              className="mx-6 mt-5 flex flex-wrap items-center gap-3 rounded-lg border border-danger-soft bg-danger-soft p-4 text-small text-danger-ink max-sm:mx-4"
            >
              <p className="min-w-0 flex-1">
                Không tải được cấu hình hệ thống. {outletContext.settingsError}
              </p>
              <button
                type="button"
                onClick={outletContext.reloadSystemSettings}
                className={cx(
                  'rounded-full border border-current px-3 py-2 font-semibold',
                  focusRing
                )}
              >
                Thử lại
              </button>
            </div>
          )}
          <HeaderSlotContext.Provider value={headerSlot}>
            <Outlet context={outletContext} />
          </HeaderSlotContext.Provider>
        </main>
      </div>
    </div>
  )
}
