import { cx } from './classes'

export const cell = 'border-b border-line px-2.5 py-3 align-middle [overflow-wrap:anywhere]'

const tableLayouts = {
  default: 'table-fixed',
  admin: '',
}

export default function DataTable({
  caption,
  columns,
  minWidth,
  ariaLabel,
  variant = 'default',
  empty,
  children,
}) {
  return (
    <div
      className="overflow-x-auto rounded-xl border border-line-strong bg-surface shadow-card lg:overflow-clip"
      tabIndex={ariaLabel ? 0 : undefined}
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
    >
      <table
        className={cx(
          'w-full border-collapse text-left',
          tableLayouts[variant] ?? tableLayouts.default,
          minWidth
        )}
      >
        <caption className="sr-only">{caption}</caption>
        <colgroup>
          {columns.map(([label, width]) => (
            <col key={label} className={width} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map(([label, , headingClass]) => (
              <th
                key={label}
                scope="col"
                className={cx(
                  'sticky top-(--sticky-offset,0px) z-10 bg-primary-soft transition-[top] duration-200 px-2.5 py-2.5 text-caption font-bold tracking-wide whitespace-nowrap text-tone uppercase shadow-[inset_0_-2px_0_color-mix(in_srgb,var(--color-tone)_30%,transparent)]',
                  headingClass
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child_td]:border-b-0">{children}</tbody>
      </table>
      {empty}
    </div>
  )
}
