import { useLayoutEffect, useRef, useState } from 'react'
import Icon from '../common/Icon'

const widthProps = (fluid, width, { flex, minWidth } = {}) =>
  fluid
    ? {
        className: 'relative block w-full',
        style: { flex, minWidth: `min(${minWidth}px, 100%)` },
      }
    : {
        className: 'relative block max-w-full min-w-0 flex-none max-sm:flex-[1_1_100%]',
        style: { width },
      }

// Trong hàng flex, ô tìm kiếm nhận hết phần dư sau các ô chọn, hẹp nhất 120px (chữ gợi ý dài thì
// bị cắt bớt). Hàng không đủ chỗ thì ô chọn cuối xuống dòng, giữ nguyên bề rộng
const SEARCH_FLUID = { flex: '1 1 120px', minWidth: 120 }

export function FilterSearch({
  value,
  onChange,
  placeholder,
  ariaLabel = 'Tìm kiếm',
  maxLength = 100,
  minWidth = 230,
  fluid = false,
}) {
  const placeholderRef = useRef(null)
  const [width, setWidth] = useState(minWidth)

  useLayoutEffect(() => {
    const element = placeholderRef.current
    if (!element) return undefined
    const measure = () => setWidth(Math.max(minWidth, element.offsetWidth + 52))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [minWidth, placeholder])

  return (
    <span {...widthProps(fluid, width, SEARCH_FLUID)}>
      <span
        ref={placeholderRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute whitespace-nowrap text-small font-normal"
      >
        {placeholder}
      </span>
      <Icon
        name="search"
        size={18}
        className="pointer-events-none absolute top-2.5 left-2.5 text-ink-subtle"
      />
      <input
        type="search"
        maxLength={maxLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-9 w-full rounded-lg border border-line-subtle bg-surface pr-2 pl-[34px] text-small font-normal text-ink shadow-md outline-none placeholder:text-ink-subtle focus:ring-2 focus:ring-focus/20"
      />
    </span>
  )
}

export function FilterSelect({
  label,
  value,
  onChange,
  children,
  ariaLabel = label,
  fluid = false,
}) {
  const prefixRef = useRef(null)
  const optionRef = useRef(null)
  const selectRef = useRef(null)
  // minWidth: vừa nhãn và lựa chọn đang chọn. Trong hàng flex ô chọn chỉ rộng đúng chừng này
  // (chọn giá trị dài thì ô dài ra, không bị cắt chữ)
  const [dimensions, setDimensions] = useState({ prefixWidth: 0, width: 165, minWidth: 0 })

  useLayoutEffect(() => {
    const prefix = prefixRef.current
    const option = optionRef.current
    const select = selectRef.current
    if (!prefix || !option || !select) return undefined
    const measure = () => {
      let longestOption = 0
      let selectedOption = 0
      for (const item of select.options) {
        option.textContent = item.textContent
        longestOption = Math.max(longestOption, option.offsetWidth)
        if (item.selected) selectedOption = option.offsetWidth
      }
      const prefixWidth = prefix.offsetWidth
      const width = Math.max(165, Math.ceil(prefixWidth + longestOption + 43))
      const minWidth = Math.ceil(prefixWidth + selectedOption + 43)
      setDimensions((current) =>
        current.prefixWidth === prefixWidth &&
        current.width === width &&
        current.minWidth === minWidth
          ? current
          : { prefixWidth, width, minWidth }
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(prefix)
    return () => observer.disconnect()
  }, [children, label, value])

  return (
    <span
      {...widthProps(fluid, dimensions.width, {
        flex: `0 0 ${dimensions.minWidth}px`,
        minWidth: dimensions.minWidth,
      })}
    >
      <span
        ref={optionRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute whitespace-nowrap text-small font-semibold"
      />
      <span
        ref={prefixRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 whitespace-nowrap text-small text-ink-muted"
      >
        {label}:
      </span>
      <select
        ref={selectRef}
        value={value}
        onChange={onChange}
        aria-label={ariaLabel}
        style={{ paddingLeft: `calc(0.75rem + ${dimensions.prefixWidth}px + 0.2rem)` }}
        className="ui-select ui-select-own-icon h-9 w-full cursor-pointer appearance-none truncate rounded-lg border border-line-subtle bg-surface pr-6 text-small font-semibold text-ink shadow-md outline-none focus:ring-2 focus:ring-focus/20"
      >
        {children}
      </select>
      <Icon
        name="next"
        size={14}
        className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rotate-90 text-ink-muted"
      />
    </span>
  )
}
