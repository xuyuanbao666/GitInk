// Self-contained README image. Only finite numeric geometry and our PNG enter the SVG.
export function cardSvg({ world, settings, width, height, png }) {
  if (!/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(png)) throw new Error('Expected PNG data URL')
  const w = Math.round(width),
    h = Math.round(height)
  if (!(w > 0 && h > 0 && w <= 8192 && h <= 8192)) throw new RangeError('Invalid canvas size')
  const id = String(world.login).replace(/[^A-Za-z0-9-]/g, '')
  const r = (() => {
    let n = world.seed >>> 0
    return () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296
  })()
  const season = Number(settings.season)
  const shade = ['#ed9b93', '#ffed8d', '#ce5822', '#fffef5'][season] || '#ffffff'
  const fragments = []
  for (let i = 0; i < 35; i++) {
    const y = (r() * 0.95 * h).toFixed(1),
      x = (r() * 0.97 * w).toFixed(1),
      s = 1 + (r() * h) / 295
    const dur = (8 + 10 * r()).toFixed(2),
      delay = (-r() * 17).toFixed(2)
    fragments.push(
      `<ellipse cx="${x}" cy="${y}" rx="${s.toFixed(1)}" ry="${(s * (season === 3 ? 1 : 0.6)).toFixed(1)}" fill="${shade}" transform="rotate(${(i * 37) % 360} ${x} ${y})" style="animation:leaf ${dur}s linear ${delay}s infinite"/>`,
    )
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="GitInk · ${id} · ${Number(world.year)} · ${Number(world.total)} contributions">
  <title>GitInk — ${id} / ${Number(world.total)} contributions</title>
  <style>
  @keyframes leaf{0%{translate:-2% -24%;opacity:0}25%{opacity:.84}60%{translate:1% 3%}75%{opacity:.78}100%{translate:5% 32%;opacity:0}}
  @keyframes wake{0%{transform:translateX(-2%);opacity:.1}55%{opacity:.9}100%{transform:translateX(3%);opacity:.1}}
  @media(prefers-reduced-motion:reduce){ellipse,path{animation:none!important}}
  </style>
  <image xlink:href="${png}" width="${w}" height="${h}"/>
  <g opacity=".86">${fragments.join('')}</g>
  <g fill="none" stroke="#fff5cb" stroke-width="${(h / 670).toFixed(1)}">
  ${Array.from({ length: 12 }, (_, i) => `<path d="M${Math.round(w * (0.36 + r() * 0.26))} ${Math.round(h * (0.715 + r() * 0.129))}h${Math.round(4 + r() * 20)}" style="animation:wake ${4 + (i % 3)}s ease-in-out -${i * 0.8}s infinite alternate"/>`).join('')}
  </g>
</svg>`
}
