import { useId } from 'react'

// Hình vẽ theo toạ độ gốc 1024px của logo, đưa về khung 64x64 để dùng chung keyframe logo-*
const FIT = 'scale(0.07683) translate(-119 -103)'
const CENTER = { transformBox: 'view-box', transformOrigin: '32px 32px' }
// Logo nằm trên nền xanh đậm (header trang người dùng, sidebar quản trị) nên vành kính và tay
// cầm có viền sáng bao ngoài để không chìm, cùng màu với logo ở khu auth
const EDGE = '#eaf1fb'
const RING = '#1b3358'

export default function Logo({ size = 40, animated = false, className = '' }) {
  // Mỗi logo một id gradient, tránh trùng khi trang có nhiều logo
  const gradientId = useId()

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {animated && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full motion-safe:animate-logo-glow"
          style={{
            inset: -size * 0.3,
            background: 'radial-gradient(circle, rgba(143,179,220,0.32), rgba(143,179,220,0) 68%)',
          }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        overflow="visible"
        fill="none"
        aria-hidden="true"
        className="relative block"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="463"
            y1="233"
            x2="463"
            y2="643"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#4fa8f5" />
            <stop offset="1" stopColor="#2563c9" />
          </linearGradient>
        </defs>

        <g
          className={animated ? 'motion-safe:animate-logo-mag' : undefined}
          style={animated ? CENTER : undefined}
        >
          <g transform={FIT}>
            {/* Viền sáng vẽ trước, dày hơn vành và tay cầm để lộ ra cả mép trong lẫn mép ngoài */}
            <g stroke={EDGE}>
              <path d="M682.2 667.2 L879 863" strokeWidth="162" strokeLinecap="round" />
              <circle cx="463" cy="448" r="288" strokeWidth="134" />
            </g>
            <path d="M682.2 667.2 L879 863" stroke={RING} strokeWidth="112" strokeLinecap="round" />
            <circle cx="463" cy="448" r="288" stroke={RING} strokeWidth="80" />
            <path d="M556.8 175.7 A288 288 0 0 1 722.9 572" stroke="#8fb3dc" strokeWidth="80" />
          </g>
        </g>

        {animated && (
          <circle
            cx="26.4"
            cy="21.6"
            r="7"
            fill="rgba(142,192,242,0.9)"
            className="motion-safe:animate-logo-snap"
            style={{ transformBox: 'fill-box', transformOrigin: 'center', opacity: 0 }}
          />
        )}

        <g
          className={animated ? 'motion-safe:animate-logo-pin' : undefined}
          style={animated ? CENTER : undefined}
        >
          <g transform={FIT}>
            <path
              d="M463 643 C430 606 312 488 312 384 A151 151 0 0 1 614 384 C614 488 496 606 463 643 Z"
              fill={`url(#${gradientId})`}
            />
            <circle cx="463" cy="379" r="65" fill="#fff" />
          </g>
        </g>
      </svg>
    </span>
  )
}
