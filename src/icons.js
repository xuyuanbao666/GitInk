const lines = {
  sound: 'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',
  muted: 'M3 9h4l5-4v14l-5-4H3z M16 10l5 5 M21 10l-5 5',
  fullscreen: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  exit: 'M9 4v5H4 M15 4v5h5 M20 15h-5v5 M9 20v-5H4',
  search: 'M16 16l5 5M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14',
  menu: 'M4 6h16 M4 12h16 M4 18h11',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  upRight: 'M6 18 18 6M7 6h11v11',
  close: 'M5 5l14 14 M19 5 5 19',
  sword: 'M7 14 18 3l4-1-1 4L10 17 M5 12l7 7 M3 21l5-5 M2 19l3 3 M12 12l6-6',
  share: 'M12 3v12m-5-7 5-5 5 5M5 11H3v9h18v-9h-2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2z M12 9a4 4 0 1 1 0 8 4 4 0 1 1 0-8',
  boost: 'm5 13 7-7 7 7m-14 5 7-7 7 7',
  compass: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20 M16 8l-2 6-6 2 2-6z',
  help: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20 M9 9a3 3 0 1 1 5 2c-1.5 1-2 1.2-2 3M12 17v.2',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4l12 8-12 8z',
  restore: 'M2 12Q12-3 22 12 12 27 2 12 M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6',
  hide: 'M3 3l18 18 M9 6q7-2 13 6l-3 3M15 18Q8 20 2 12l3-4',
  spring:
    'M12 8C5-1 19-1 12 8ZM8.6 10C-2 4 2 17 8.6 10ZM15.4 10C26 4 22 17 15.4 10ZM14 14C23 13 17 26 14 14ZM10 14C1 13 7 26 10 14ZM12 10a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3',
  summer: 'M4 18C0 3 15 8 20 3c2 16-9 20-16 15ZM3 21l12-10m-6 5v-4',
  autumn: 'M12 2l3 6 4-2-1 6 4 1-6 5h-4l-4 1-6-6 4-1-1-6 5 2z M12 11v11',
  winter:
    'M12 2v20 M3.34 7l17.32 10m0-10L3.34 17 M9 4l3 3 3-3 M9 20l3-3 3 3 M4 10l4-1-1-4 M17 5l-1 4 4 1 M4 14l4 1-1 4 M17 19l-1-4 4-1',
  dawn: 'M2 16h20 M5 20h14 M6 16a6 6 0 0 1 12 0M12 7V2m-3 3 3-3 3 3M4 8l2 2M20 8l-2 2',
  day: 'M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19',
  dusk: 'M2 16h20M4 20h16M6 16a6 6 0 0 1 12 0M12 2v4 M5 6l2 2M19 6l-2 2M2 11l2 .7m18-.7-2 .7',
  night: 'M20 14a9 9 0 0 1-11-11 9.25 9.25 0 1 0 11 11 M17 3v6m-3-3h6',
  link: 'M8 12l-2 2a3 3 0 0 0 4 4l3-3 M11 9l3-3a3 3 0 1 1 4 4l-2 2 M9 15l6-6',
  copy: 'M8 8h12v13H8zM4 16H3V3h12v1',
  edit: 'M4 17 17 4l3 3L7 20l-4 1zM14 7l3 3',
  screen: 'M2 5h20v13H2zm10 13v3M8 21h8',
  mobile: 'M7 2h10q1 0 1 1v18q0 1-1 1H7q-1 0-1-1V3q0-1 1-1M11 18h2',
  film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',
  code: 'm8 6-6 6 6 6 M16 6l6 6-6 6M14 3l-4 18',
  file: 'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h5',
  refresh: 'M20 5v5h-5M4 19v-5h5 M5 8a8 8 0 0 1 15 2 M4 14a8 8 0 0 0 15 2',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 14h2M14 14h2M8 17h2',
  peak: 'M2 20 10 4l4 7 2-4 6 13z M7 10l3 2 2.5-3',
  github:
    'M9 21v-3.6c-4 1.4-4-1.6-5.7-2.4M15 21v-3.8c0-1.4-.6-2.1-1.2-2.5 3.8-.35 6.2-1.6 6.2-6.1a5 5 0 0 0-1.4-3.5c.1-1.1.2-2.2-.35-3.1A7.6 7.6 0 0 0 15 3.2a13.8 13.8 0 0 0-6 0A7.6 7.6 0 0 0 5.7 2c-.5.9-.45 2-.3 3.1A5.2 5.2 0 0 0 4 8.6c0 4.5 2.4 5.75 6.2 6.1-1.1.8-1.2 1.7-1.2 2.7',
}
export const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  lines[name] +
  '"/></svg>'
export function icons(node = document) {
  node.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
}
