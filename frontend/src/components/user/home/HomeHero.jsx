import { useEffect, useId, useRef, useState } from 'react'
import { useFeedCategoryList } from '../../../hooks/useFeedCategories'
import Icon from '../../common/Icon'
import { buttonClass } from '../buttonClass'
import { cx, focusRing } from '../classes'
import { PeekCat, PeekDog } from '../mascots/PeekPets'
import CategoryIcon from './CategoryIcon'
import BannerScene from './BannerScene'
import { SKY_STARS } from './skyStars'

const HEADER_HEIGHT = 64

export default function HomeHero({ search, category, onFilter, onSearchPassed, hot = false }) {
  const searchRef = useRef(null)

  useEffect(() => {
    if (!onSearchPassed) return undefined
    const check = () => {
      const node = searchRef.current
      if (node) onSearchPassed(node.getBoundingClientRect().bottom <= HEADER_HEIGHT)
    }
    check()
    const frame = requestAnimationFrame(check)
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
      onSearchPassed(false)
    }
  }, [onSearchPassed])

  return (
    // Banner lùi lên nằm dưới header (cao 4rem, trong suốt khi ở đầu trang) để hai phần liền một nền
    <section aria-label="Tìm đồ thất lạc">
      <div className="@container relative overflow-hidden rounded-b-[28px] bg-au-sky-1 bg-linear-to-r from-au-sky-1 via-au-sky-2 to-au-sky-3 -mt-16 px-4 pt-19 pb-5 sm:rounded-b-[44px] sm:px-6 sm:pt-21 sm:pb-7 lg:rounded-none lg:pt-22 lg:pb-14">
        <Ribbons />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_45%_70%_at_88%_0%,color-mix(in_srgb,var(--color-au-sun)_58%,transparent),transparent_70%),radial-gradient(ellipse_30%_45%_at_4%_100%,color-mix(in_srgb,var(--color-au-sun)_16%,transparent),transparent_70%)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-(--au-star-opacity)"
          style={{ backgroundImage: SKY_STARS }}
        />
        {!hot && <BannerScene />}
        <MobileWaves />
        <p className="relative m-0 text-center text-lg leading-snug font-bold tracking-tight text-balance text-white sm:text-display lg:text-[28px]">
          {hot ? (
            <>
              Những tin đang được cộng đồng{' '}
              <span className="whitespace-nowrap text-au-accent">quan tâm</span>
            </>
          ) : (
            <>
              LostLink - Tìm đồ thất lạc,{' '}
              <span className="whitespace-nowrap text-au-accent">kết nối trao trả</span>
            </>
          )}
        </p>

        <div ref={searchRef} className="relative mx-auto mt-4 max-w-3xl">
          <HeroSearch search={search} />
        </div>

        <div className="relative mx-auto mt-4 max-w-240">
          <CategoryStrip value={category} onPick={(value) => onFilter({ category: value })} />
        </div>

        <Waves />
      </div>
    </section>
  )
}

function MobileWaves() {
  return (
    <svg
      viewBox="0 0 240 52"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full sm:h-16 lg:hidden"
    >
      <path
        d="M-10 28 C50 10 110 40 170 22 C200 14 225 18 250 14 L250 52 L-10 52Z"
        className="fill-white"
        opacity="0.1"
      />
      <path
        d="M-10 38 C60 22 120 48 180 32 C210 25 230 28 250 26 L250 52 L-10 52Z"
        className="fill-au-sun"
        opacity="0.16"
      />
    </svg>
  )
}

const waveClass = 'pointer-events-none absolute inset-x-0 -bottom-px hidden h-14 w-full lg:block'
const ghostClass =
  'pointer-events-none absolute bottom-3.5 hidden h-18 w-auto opacity-[0.3] brightness-0 invert xl:block'

function Waves() {
  return (
    <>
      <svg
        viewBox="0 0 1200 70"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={waveClass}
      >
        <path
          d="M0 30 C150 5 300 55 480 32 C660 8 820 50 980 28 C1080 15 1150 22 1200 18 L1200 70 L0 70Z"
          className="fill-white"
          opacity="0.12"
        />
        <path
          d="M0 44 C180 18 340 62 540 40 C720 20 900 60 1060 38 C1120 30 1170 34 1200 32 L1200 70 L0 70Z"
          className="fill-au-sun"
          opacity="0.18"
        />
      </svg>
      <PeekCat tailLeft aria-hidden="true" className={cx(ghostClass, 'left-16 2xl:left-24')} />
      <PeekDog aria-hidden="true" className={cx(ghostClass, 'right-16 2xl:right-24')} />
      <svg
        viewBox="0 0 1200 70"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={waveClass}
      >
        <path
          d="M0 56 C200 34 380 70 600 52 C800 36 980 66 1200 48 L1200 70 L0 70Z"
          className="fill-canvas"
        />
      </svg>
    </>
  )
}

function Ribbons() {
  return (
    <svg
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <path
        d="M-50 250 C250 140 450 330 760 210 C980 120 1100 190 1260 130 L1260 300 L-50 300Z"
        fill="#fff"
        opacity="0.07"
      />
      <path
        d="M-50 110 C200 30 420 190 700 100 C930 30 1080 80 1260 20"
        fill="none"
        stroke="#fff"
        strokeWidth="46"
        strokeLinecap="round"
        opacity="0.06"
      />
      <path
        d="M-50 175 C220 95 460 255 760 155 C960 95 1100 145 1260 95"
        fill="none"
        stroke="#bfe3ff"
        strokeWidth="14"
        strokeLinecap="round"
        opacity="0.12"
      />
      <circle cx="140" cy="50" r="80" fill="#fff" opacity="0.05" />
      <circle cx="1080" cy="240" r="100" fill="#7dd3fc" opacity="0.08" />
    </svg>
  )
}

function HeroSearch({ search }) {
  const { value, onChange, onSearch, onClear } = search
  const submit = (e) => {
    e.preventDefault()
    if (value.trim()) onSearch(value.trim())
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className="relative flex items-center gap-1.5 rounded-full bg-surface p-1.5 shadow-dialog ring-1 ring-line transition focus-within:ring-2 focus-within:ring-primary/45"
    >
      <label htmlFor="hero-search" className="sr-only">
        Tìm bài đăng
      </label>
      <Icon name="search" size={18} className="ml-3 shrink-0 text-ink-subtle" />
      <input
        id="hero-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Tìm đồ vật, khu vực, người đăng…"
        className="h-10 min-w-0 flex-1 border-0 bg-transparent px-1 text-body text-ink outline-none placeholder:text-ink-subtle [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="Xoá từ khoá"
          onClick={onClear}
          className={cx(
            'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-subtle hover:bg-line-subtle hover:text-ink',
            focusRing
          )}
        >
          <Icon name="close" size={14} />
        </button>
      )}

      <button
        type="submit"
        className={buttonClass({
          variant: 'primary',
          size: 'lg',
          className: 'max-sm:px-3 sm:px-5',
        })}
      >
        <Icon name="search" size={16} className="sm:hidden" />
        <span className="max-sm:sr-only">Tìm kiếm</span>
      </button>
    </form>
  )
}

const ALL_ICON = '/images/categories/tat-ca.png'

// Dáng sợi len ở giữa chuỗi danh mục, t chạy từ hạt đầu (0) tới hạt cuối (1)
const SAG = 26
const sagCurve = (t) =>
  Math.sin(Math.PI * t ** 1.5) + 0.08 * Math.sin(3 * Math.PI * t) + 0.3 * t ** 3

// Tâm mỗi hạt nằm đúng trên sợi len vì hạt chia đều bề ngang như các điểm lấy mẫu của sợi
const sagAt = (index, count) => (count < 2 ? 0 : SAG * sagCurve(index / (count - 1)))
const END_DROP = SAG * sagCurve(1)

// Lấy mẫu dáng sợi rồi nối bằng đường cong mượt (Catmull-Rom đổi sang Bézier bậc ba). Trục ngang
// theo viewBox rộng 1000, trục dọc theo px
const THREAD = (() => {
  const points = Array.from({ length: 41 }, (_, i) => [i * 25, 1 + SAG * sagCurve(i / 40)])
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))]
  const r = (n) => Math.round(n * 10) / 10
  let d = `M${points[0][0]} ${r(points[0][1])}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${p2[0]} ${r(p2[1])}`
  }
  return { d, depth: Math.ceil(Math.max(...points.map(([, y]) => y))) + 2 }
})()

// Kích thước chuỗi dùng chung cho hạt, sợi len và cuộn len. --bead: đường kính hạt, --item: bề
// ngang mỗi danh mục, --yarn: bề ngang hình cuộn len kèm đoạn sợi xoắn, --lead: chỗ trống bên trái
// vừa đủ cho hình đó. --thread là độ dày sợi theo px, --curl là cùng độ dày đó đổi ra đơn vị
// viewBox của hình cuộn len (120 / bề ngang thật) để hai đoạn sợi nối liền không lệch nét
const TRACK_SIZES =
  '[--bead:2.75rem] [--item:3rem] [--yarn:5rem] [--thread:1.5px] [--curl:2.25] [--lead:calc(var(--yarn)-var(--item)/2)] sm:[--bead:3.5rem] sm:[--item:4.5rem] sm:[--yarn:7.5rem] sm:[--thread:2.2px] sm:[--curl:2.2] lg:[--bead:4rem] lg:[--item:5.5rem]'
const BEAD_CENTER = 'top-[calc(0.5rem+var(--bead)/2)]'

function CategoryThumb({ icon, name, active }) {
  const [broken, setBroken] = useState(false)

  return (
    <span
      className={cx(
        'grid size-(--bead) place-items-center rounded-full ring-1 backdrop-blur-sm transition-[translate,background-color,box-shadow] duration-200 group-hover:-translate-y-1',
        active
          ? 'bg-white text-primary shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-au-accent)_35%,transparent)] ring-white'
          : 'bg-white/10 text-white ring-white/25 group-hover:bg-white/20'
      )}
    >
      {icon && !broken ? (
        <img
          src={icon}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="size-[calc(var(--bead)*0.66)] object-contain"
        />
      ) : (
        <CategoryIcon name={name} size={22} />
      )}
    </span>
  )
}

// Sợi len xâu qua tâm các hạt
function ThreadLine() {
  return (
    <svg
      viewBox={`0 0 1000 ${THREAD.depth}`}
      preserveAspectRatio="none"
      style={{ height: THREAD.depth }}
      className={cx(
        'absolute left-[calc(var(--lead)+var(--item)/2)] w-[calc(100%-var(--lead)-var(--item)-0.5rem)] overflow-visible motion-safe:animate-ll-thread-draw',
        BEAD_CENTER
      )}
    >
      <path
        d={THREAD.d}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ strokeWidth: 'var(--thread)' }}
      />
    </svg>
  )
}

// Cuộn len bên trái
function YarnBall() {
  return (
    <svg
      viewBox="0 0 120 80"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ strokeWidth: 'var(--curl)' }}
      className="absolute top-[calc(0.5rem+var(--bead)/2-var(--yarn)/12)] left-0 h-[calc(var(--yarn)*2/3)] w-(--yarn) overflow-visible"
    >
      <defs>
        <clipPath id="hero-yarn-ball">
          <circle cx="24" cy="56" r="17" />
        </clipPath>
      </defs>
      <g className="origin-center [transform-box:fill-box] motion-safe:animate-ll-yarn-roll">
        <circle cx="24" cy="56" r="17" fill="currentColor" fillOpacity="0.1" />
        <path
          clipPath="url(#hero-yarn-ball)"
          d="M4 50 C 16 40, 34 41, 44 54 M4 62 C 16 48, 34 50, 44 66"
        />
      </g>
      <path
        pathLength="1"
        strokeDasharray="1 1"
        className="motion-safe:animate-ll-yarn-unwind"
        d="M12 69 C 10 57, 22 43, 36 42 C 48 41, 56 26, 66 27 C 77 28, 76 44, 65 44 C 54 44, 58 20, 76 14 C 90 10, 106 10, 120 10"
      />
    </svg>
  )
}

// Hai đầu sợi len để bóng mèo (trái) và cún (phải) ở chân banner ngậm, chỉ hiện từ xl như hai bóng
function PetLeashes() {
  const id = useId()
  const line = {
    fill: 'none',
    strokeLinecap: 'round',
    vectorEffect: 'non-scaling-stroke',
    style: { strokeWidth: 'var(--thread)' },
  }
  const fade = (from, to) => (
    <>
      <stop offset="0" stopColor="currentColor" stopOpacity={from} />
      <stop offset="1" stopColor="currentColor" stopOpacity={to} />
    </>
  )
  const tail =
    'absolute h-5 w-3 overflow-visible motion-safe:animate-ll-fade [animation-delay:1.6s]'

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden text-white/75 xl:block"
    >
      <svg
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        className="absolute top-[86px] left-[calc(587px-50cqw)] h-[calc(100%-74px)] w-[calc(50cqw-580px)] overflow-visible motion-safe:animate-ll-leash-back 2xl:left-[calc(619px-50cqw)] 2xl:w-[calc(50cqw-612px)]"
      >
        <defs>
          <linearGradient id={`${id}cat`}>{fade(0.6, 1)}</linearGradient>
        </defs>
        <path
          d="M0 100 C 140 100, 260 72, 460 46 S 860 0, 1000 0"
          stroke={`url(#${id}cat)`}
          {...line}
        />
      </svg>
      <svg
        viewBox="0 0 12 20"
        strokeOpacity="0.6"
        className={cx(
          tail,
          'top-[calc(100%+12px)] left-[calc(577px-50cqw)] 2xl:left-[calc(609px-50cqw)]'
        )}
      >
        <path d="M10 0 C 5 0, 2 4, 3 18" stroke="currentColor" {...line} />
      </svg>
      <svg
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        style={{
          marginTop: END_DROP,
          height: `calc(100% - 0.5rem - var(--bead) / 2 + ${12 - END_DROP}px)`,
        }}
        className="absolute top-[calc(0.5rem+var(--bead)/2)] left-[calc(100%-0.5rem-var(--item)/2)] w-[calc(50cqw-578px+0.5rem+var(--item)/2)] overflow-visible motion-safe:animate-ll-leash 2xl:w-[calc(50cqw-610px+0.5rem+var(--item)/2)]"
      >
        <defs>
          <linearGradient id={`${id}dog`}>{fade(1, 0.6)}</linearGradient>
        </defs>
        <path
          d="M0 0 C 260 -4, 540 22, 740 62 S 880 100, 1000 100"
          stroke={`url(#${id}dog)`}
          {...line}
        />
      </svg>
      <svg
        viewBox="0 0 12 20"
        strokeOpacity="0.6"
        className={cx(
          tail,
          'top-[calc(100%+12px)] left-[calc(100%+50cqw-580px)] 2xl:left-[calc(100%+50cqw-612px)]'
        )}
      >
        <path d="M2 0 C 7 0, 10 4, 9 18" stroke="currentColor" {...line} />
      </svg>
    </span>
  )
}

function CategoryStrip({ value, onPick }) {
  const { categories, loading } = useFeedCategoryList()
  const items = [{ slug: '', name: 'Tất cả', icon: ALL_ICON }, ...categories]
  const listRef = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: true })
  const count = loading ? 9 : items.length

  const checkEdges = () => {
    const el = listRef.current
    if (!el) return
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    })
  }

  const scrollBy = (direction) => {
    const el = listRef.current
    if (!el) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
  }

  useEffect(() => {
    checkEdges()
    window.addEventListener('resize', checkEdges)
    return () => window.removeEventListener('resize', checkEdges)
  }, [categories])

  // Mép còn nội dung bị cuộn khuất thì mờ dần vào nền trời thay vì phủ một lớp màu
  const fade = (open) => (open ? '#000' : 'transparent')
  const mask = `linear-gradient(to right, ${fade(edges.start)}, #000 3rem, #000 calc(100% - 3rem), ${fade(edges.end)})`

  return (
    <div className={cx('relative', TRACK_SIZES)}>
      <PetLeashes />
      <div
        ref={listRef}
        role="group"
        aria-label="Lọc theo danh mục"
        aria-busy={loading}
        onScroll={checkEdges}
        style={{ maskImage: mask }}
        className="overflow-x-auto [scrollbar-width:none]"
      >
        <div
          style={{ paddingBottom: THREAD.depth + 4 }}
          className={cx(
            'relative flex w-max min-w-full justify-between gap-1 pt-2 pr-2 pl-(--lead)'
          )}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 text-white/75">
            <ThreadLine />
            <YarnBall />
          </span>
          {loading
            ? Array.from({ length: count }, (_, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  style={{ translate: `0 ${sagAt(index, count)}px` }}
                  className="flex w-(--item) shrink-0 flex-col items-center gap-1.5"
                >
                  <span className="size-(--bead) animate-pulse rounded-full bg-white/15" />
                  <span className="hidden h-2.5 w-12 animate-pulse rounded-full bg-white/15 sm:block" />
                </span>
              ))
            : items.map(({ slug, name, icon }, index) => {
                const active = value === slug
                return (
                  <button
                    key={slug || 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPick(slug)}
                    style={{ translate: `0 ${sagAt(index, count)}px` }}
                    className={cx(
                      'group relative flex w-(--item) shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-0 bg-transparent p-0 text-caption leading-tight [text-shadow:0_1px_2px_rgb(5_11_22/0.45)] transition-colors',
                      active
                        ? 'font-bold text-white'
                        : 'font-medium text-white/85 hover:text-white',
                      focusRing
                    )}
                  >
                    <CategoryThumb icon={icon} name={name} active={active} />
                    <span className="line-clamp-2 px-0.5 text-center text-balance max-sm:sr-only sm:min-h-[2lh]">
                      {name}
                    </span>
                  </button>
                )
              })}
        </div>
      </div>
      {!edges.start && (
        <StripArrow
          label="Danh mục trước"
          icon="back"
          className="left-0"
          onClick={() => scrollBy(-1)}
        />
      )}
      {!edges.end && (
        <StripArrow
          label="Xem thêm danh mục"
          icon="next"
          className="right-0"
          onClick={() => scrollBy(1)}
        />
      )}
    </div>
  )
}

function StripArrow({ label, icon, className, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cx(
        'absolute top-[calc(0.5rem+var(--bead)/2)] hidden size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/30 bg-white/15 text-white shadow-[0_6px_16px_-6px_rgb(5_11_22/0.5)] backdrop-blur-sm transition-colors hover:bg-white/25 sm:grid',
        focusRing,
        className
      )}
    >
      <Icon name={icon} size={18} />
    </button>
  )
}
