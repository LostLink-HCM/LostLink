export default function Notice({ children, tone = 'info' }) {
  const toneClass =
    tone === 'success'
      ? 'border-success/30 bg-success-soft text-success-ink'
      : 'border-primary-soft bg-primary-subtle text-primary'

  return (
    <p
      role="status"
      className={`mb-3.5 rounded-lg border px-4 py-3 text-small leading-relaxed [overflow-wrap:anywhere] ${toneClass}`}
    >
      {children}
    </p>
  )
}
