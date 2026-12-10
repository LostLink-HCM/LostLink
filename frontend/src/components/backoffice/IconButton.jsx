import Icon from '../common/Icon'
import { cx, focusRing } from './classes'

const tones = {
  neutral: 'hover:bg-primary-subtle hover:text-primary',
  view: 'hover:bg-primary-soft hover:text-primary',
  edit: 'hover:bg-warning-soft hover:text-warning',
  warning: 'hover:bg-warning-soft hover:text-warning',
  danger: 'hover:bg-danger-soft hover:text-danger',
  success: 'hover:bg-success-soft hover:text-success',
}
const coloredTones = {
  neutral: 'bg-primary-subtle text-primary',
  view: 'bg-primary-subtle text-primary',
  edit: 'bg-warning-soft text-warning',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger-ink',
  success: 'bg-success-soft text-success',
}
// Nút ở cột thao tác của bảng
const tintedTones = {
  neutral:
    'border-primary/15 bg-primary-soft text-primary enabled:hover:border-primary enabled:hover:bg-primary enabled:hover:text-white',
  view: 'border-primary/15 bg-primary-soft text-primary enabled:hover:border-primary enabled:hover:bg-primary enabled:hover:text-white',
  edit: 'border-warning/25 bg-warning-soft text-warning-ink enabled:hover:border-warning enabled:hover:bg-warning enabled:hover:text-white',
  warning:
    'border-warning/25 bg-warning-soft text-warning-ink enabled:hover:border-warning enabled:hover:bg-warning enabled:hover:text-white',
  danger:
    'border-danger/20 bg-danger-soft text-danger-ink enabled:hover:border-danger enabled:hover:bg-danger enabled:hover:text-white',
  success:
    'border-success/20 bg-success-soft text-success-ink enabled:hover:border-success enabled:hover:bg-success enabled:hover:text-white',
  // Nút không dùng được ở dòng này: xám hẳn để không lẫn với nút màu đang bấm được
  muted: 'border-line bg-surface-muted text-ink-subtle',
}

const sizes = {
  30: 'size-[30px]',
  32: 'size-8',
  36: 'size-9',
}

export default function IconButton({
  icon,
  label,
  danger = false,
  tone = 'neutral',
  colored = false,
  tinted = false,
  size = 32,
  bordered = false,
  title,
  className,
  ...props
}) {
  const resolvedTone = danger ? 'danger' : tone
  const sizeClass = sizes[size] || sizes[32]

  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? label}
      className={cx(
        'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border p-0 transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        !colored && !tinted && 'text-ink-subtle',
        sizeClass,
        tinted
          ? tintedTones[resolvedTone]
          : colored
            ? 'border-transparent'
            : bordered
              ? 'border-line bg-surface'
              : 'border-transparent bg-transparent',
        !tinted && tones[resolvedTone],
        colored && !tinted && coloredTones[resolvedTone],
        focusRing,
        className
      )}
      {...props}
    >
      <Icon name={icon} size={Math.round(size * 0.55)} />
    </button>
  )
}
