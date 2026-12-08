import Icon from '../common/Icon'
import { cx, focusRing } from './classes'

const variants = {
  primary: 'border-tone bg-tone text-white hover:border-tone-hover hover:bg-tone-hover',
  secondary: 'border-line bg-surface text-tone hover:border-tone/30 hover:bg-tone/6',
  danger: 'border-danger bg-danger text-white hover:brightness-95',
  'danger-subtle': 'border-[#e4bbc5] bg-[#fff7f8] text-danger-ink hover:bg-danger-soft',
  // Thao tác nguy hiểm ít dùng: xám như nút phụ, rê vào hoặc focus mới chuyển đỏ
  'danger-quiet':
    'border-line bg-surface text-ink-muted enabled:hover:border-danger/40 enabled:hover:bg-danger-soft enabled:hover:text-danger-ink focus-visible:text-danger-ink',
  success: 'border-success bg-success text-white hover:brightness-95',
  warning: 'border-warning bg-warning text-white hover:brightness-95',
  ghost:
    'border-transparent bg-transparent text-ink-muted hover:bg-primary-subtle hover:text-primary',
}

const sizes = {
  md: 'h-9 px-3 text-small',
  sm: 'h-8 px-2.5 text-caption',
}

export default function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  icon,
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        variants[variant],
        sizes[size],
        focusRing,
        className
      )}
      {...props}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  )
}
