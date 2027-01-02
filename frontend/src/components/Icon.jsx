const iconPaths = {
  dashboard: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  database: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  sparkles: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 14l1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14zM5 2l.8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8L5 2z',
  chart: 'M4 19V5M4 19h17M8 16v-5M13 16V7M18 16v-8',
  route: 'M4 5h4v4H4zM16 15h4v4h-4zM8 7h3a3 3 0 0 1 3 3v4a3 3 0 0 0 3 3h1',
  filter: 'M4 5h16M7 12h10M10 19h4M7 5v2M17 10v2M10 17v2',
  records: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  salary: 'M12 2v20M17 6.5c0-1.7-2.2-3-5-3S7 4.8 7 6.5 9.2 9.5 12 9.5s5 1.3 5 3-2.2 3-5 3-5-1.3-5-3',
  median: 'M4 12h16M4 8v8M20 8v8M12 5v14',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  briefcase: 'M3 7h18v13H3zM8 7V4h8v3M3 12h18M10 12v2h4v-2',
  table: 'M3 4h18v16H3zM3 10h18M9 4v16M15 4v16',
  search: 'M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4zM16 16l5 5',
  moon: 'M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5z',
  sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  distribution: 'M4 19V5M4 19h17M7 16h3v-5H7zM12 16h3V7h-3zM17 16h3V9h-3z',
  roles: 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 4.2a4 4 0 0 1 0 7.6M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35',
  compare: 'M4 18V6M4 18h16M8 15v-4M12 15V7M16 15V9',
  scatter: 'M5 19V5M5 19h15M9 15h.01M12 10h.01M16 13h.01M18 7h.01M10 8h.01',
  boxplot: 'M3 12h4M17 12h4M7 7h10v10H7zM12 7v10M3 9v6M21 9v6',
  correlation: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6zM10 7h4M7 10v4M17 10v4M10 17h4',
  model: 'M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10M8 5l8 4',
  lightbulb: 'M9 18h6M10 22h4M8 14.5a7 7 0 1 1 8 0c-.8.6-1 1.2-1 2.5h-6c0-1.3-.2-1.9-1-2.5z',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22zM4 4.5v17.5M8 6h8M8 10h8',
}

export default function Icon({ name, size = 18, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={iconPaths[name] || iconPaths.chart} />
    </svg>
  )
}
