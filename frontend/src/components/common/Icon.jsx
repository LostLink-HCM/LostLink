const paths = {
  heart:
    'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z',
  gift: 'M3 8h18v4H3zM12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5',
  unlock:
    'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 11V7a5 5 0 0 1 9.5-2',
  shieldOff: 'm3 3 18 18M4 4v8c0 6 8 10 8 10s3-1.5 5.4-4M20 13V5l-8-3-3 1',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  category: 'M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm14 0v7m-3-3.5h7',
  settings: 'M4 7h16M4 17h16M8 4v6m8 4v6',
  trendUp: 'm3 17 6-6 4 4 8-10M15 5h6v6',
  trendDown: 'm3 7 6 6 4-4 8 10M15 19h6v-6',
  activity: 'M2 12h4l3-8 6 16 3-8h4',
  external: 'M15 3h6v6m0-6L10 14M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 4 7 7',
  compose:
    'M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M18 2l4 4-10 10-5 1 1-5L18 2Z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10h.01',
  reply: 'm9 5-7 7 7 7M2 12h11a8 8 0 0 1 8 8v-3a9 9 0 0 0-9-9',
  send: 'm22 2-7 20-4-9-9-4L22 2ZM11 13 22 2',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 2 10 7L22 6',
  history: 'M3 3v6h6M3 9a9 9 0 1 1-.5 7M12 7v5l3 2',
  warning:
    'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4m0 4h.01',
  trophy: 'M9 21h6M12 14v7M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3',
  star: 'm12 2 3.1 6.3L22 9.3l-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1L12 2Z',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  eyeOff:
    'M3 3 21 21M10.6 4.1 12 4c7 0 11 8 11 8a19 19 0 0 1-3 4M6.5 6.5C3 9 1 12 1 12s4 8 11 8a12 12 0 0 0 5.5-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2',
  eyeCheck: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm7-0.2 2 2 4-4',
  lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 11V7a5 5 0 0 1 10 0v4',
  dashboard: 'M3 3h7v9H3V3Zm11 0h7v5h-7V3Zm0 9h7v9h-7v-9ZM3 16h7v5H3v-5Z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  check: 'm8 12 3 3 9-10M21 12a9 9 0 1 1-6-8.5',
  flag: 'M4 22V3c5-4 10 4 16 0v12c-6 4-11-4-16 0',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
  crown: 'M3 7l4.5 5L12 5l4.5 7L21 7l-2 11H5L3 7ZM5 21h14',
  filter: 'M4 5h16l-6 7.5V18l-4 2v-7.5L4 5Z',
  chat: 'M21 11.5a8.5 8.5 0 0 1-12 7.7L3 21l1.8-6A8.5 8.5 0 1 1 21 11.5Z',
  comment:
    'M21 11.5a8.5 8.5 0 0 1-12 7.7L3 21l1.8-6A8.5 8.5 0 1 1 21 11.5ZM8 12h.01M12 12h.01M16 12h.01',
  bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M10 21h4',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  calendar:
    'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  reset: 'M21 4v6h-6M3 20v-6h6M4 9a8 8 0 0 1 13-5l4 6M3 14l4 6a8 8 0 0 0 13-5',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5M12 15V3',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18 2l4 4-12 12-5 1 1-5L18 2Z',
  pin: 'M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  share:
    // Khung vuông hở góc trên phải, mũi tên cong vươn ra ngoài
    'M11 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4M8.5 15.5c.6-4.6 3.8-7.5 8.5-7.5h3M16.5 4.5 20 8l-3.5 3.5',
  link: 'M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7L11 5M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-1.5',
  close: 'm6 6 12 12M6 18 18 6',
  bookmark: 'M6 3h12v18l-6-4-6 4V3Z',
  more: 'M6 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm7 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm7 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  back: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  home: 'm3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8',
  plus: 'M12 5v14M5 12h14',
  // Đĩa mềm: dùng cho nút Lưu, tách khỏi dấu check (xác nhận, đã đọc, duyệt)
  save: 'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v5h7V3M7 21v-7h10v7',
  locate:
    'M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  route:
    'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15V9a4 4 0 0 1 4-4h5M18 9v6a4 4 0 0 1-4 4H9',
  image:
    'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 6a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm11 6-5-5L5 21',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
}

export default function Icon({ name, size = 18, className }) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.list} />
    </svg>
  )
}
