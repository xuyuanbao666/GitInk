import { periodKey } from '../period.js'
import { viewMonth } from '../scene.js'
import { daylight, random } from '../world.js'

function mineralMotion(w, h, season, r) {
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
  return {
    css: `@keyframes leaf{0%{translate:-2% -24%;opacity:0}25%{opacity:.84}60%{translate:1% 3%}75%{opacity:.78}100%{translate:5% 32%;opacity:0}}
  @keyframes wake{0%{transform:translateX(-2%);opacity:.1}55%{opacity:.9}100%{transform:translateX(3%);opacity:.1}}
  @media(prefers-reduced-motion:reduce){ellipse,path{animation:none!important}}`,
    marks: `<g opacity=".86">${fragments.join('')}</g>
  <g fill="none" stroke="#fff5cb" stroke-width="${(h / 670).toFixed(1)}">
  ${Array.from({ length: 12 }, (_, i) => `<path d="M${Math.round(w * (0.36 + r() * 0.26))} ${Math.round(h * (0.715 + r() * 0.129))}h${Math.round(4 + r() * 20)}" style="animation:wake ${4 + (i % 3)}s ease-in-out -${i * 0.8}s infinite alternate"/>`).join('')}
  </g>`,
  }
}

function inkMotion(w, h, season, r, night, month) {
  const scale = Math.max(0.34, Math.min(w, h) / 640)
  const rain = month === 4 || month === 6
  const winter = season === 3 && month !== 2,
    summer = season === 1 && !rain
  const soot = night ? '#c2cccb' : '#374542'
  const accent = night ? '#ee9c81' : '#ac3c2c'
  const paper = '#fffdf3'
  const marks = []
  // Scatter just beyond the inscription. Only the outer group drifts, keeping
  // each petal's individual brush angle independent of the direction of travel.
  for (let i = 0; i < (winter ? 30 : 17); i++) {
    const x = Math.round((0.21 + r() * 0.72) * w)
    const y = Math.round((summer ? 0.47 + r() * 0.23 : 0.08 + r() * 0.54) * h)
    const size = ((0.55 + r() * 0.69) * scale).toFixed(2)
    const time = (rain ? 1.5 + r() : 11 + r() * 10).toFixed(2)
    const delay = (-r() * 21).toFixed(2)
    const color = rain
      ? soot
      : winter
        ? paper
        : summer
          ? night
            ? '#f6e3ae'
            : paper
          : i % 4 === 0
            ? accent
            : soot
    const mark = rain
      ? '<path d="M0 0L-5 20" stroke="currentColor" stroke-width="0.85" opacity=".5"/>'
      : winter || summer
        ? '<circle r="2.1"/>'
        : season === 2
          ? '<path d="M-7 1Q0-4 7-1Q1 3-7 1Z"/>'
          : '<path d="M-5 0Q-2-4 4-2L3 0L5 1Q1 4-5 0Z"/>'
    marks.push(
      `<g style="animation:${rain ? 'rain' : summer ? 'glimmer' : 'drift'} ${time}s linear ${delay}s infinite"><g transform="translate(${x} ${y}) rotate(${rain ? 0 : (i * 137) % 360}) scale(${size})" color="${color}" fill="${color}">${mark}</g></g>`,
    )
  }

  // Paired, tapering reflections stay in the open water above the signature.
  for (let i = 0; i < 9; i++) {
    const x = Math.round((0.35 + r() * 0.27) * w)
    const y = Math.round((0.711 + r() * 0.115) * h)
    const length = ((0.52 + r() * 0.8) * scale).toFixed(2)
    marks.push(
      `<g style="animation:current ${5 + (i % 4)}s ease-in-out -${i}s infinite alternate"><path transform="translate(${x} ${y}) scale(${length} ${scale.toFixed(2)})" fill="${i % 3 ? paper : soot}" d="M-23 0Q-2-2 20 0Q2 1-23 0M-6 3Q7 2 30 3Q5 5-6 3"/></g>`,
    )
  }
  return {
    css: `@keyframes drift{0%{transform:translate(-2%,-12%);opacity:0}25%{opacity:.62}48%{transform:translate(2%,1%)}72%{transform:translate(1%,8%);opacity:.51}100%{transform:translate(4%,16%);opacity:0}}
  @keyframes rain{0%{transform:translate(1%,-10%);opacity:0}40%{opacity:.5}100%{transform:translate(-4%,34%);opacity:0}}
  @keyframes glimmer{0%,100%{opacity:0}32%,74%{opacity:.82}56%{transform:translate(2%,-5%);opacity:.18}}
  @keyframes current{0%{transform:translateX(-1%);opacity:.06}57%{opacity:.72}100%{transform:translateX(2%);opacity:.1}}
  @media(prefers-reduced-motion:reduce){.ink-motion{display:none}.ink-motion g{animation:none!important}}`,
    marks: `<g class="ink-motion">${marks.join('')}</g>`,
  }
}

// Self-contained README image. Only finite numeric geometry and our PNG enter the SVG.
export function cardSvg({ world, settings, width, height, png }) {
  if (!/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(png)) throw new Error('Expected PNG data URL')
  const w = Math.round(width),
    h = Math.round(height)
  if (!(w > 0 && h > 0 && w <= 8192 && h <= 8192)) throw new RangeError('Invalid canvas size')
  const id = String(world.login).replace(/[^A-Za-z0-9-]/g, '')
  const r = random(world.seed)
  const season = Number(settings.season)
  const { css, marks } =
    settings.style === 'mineral'
      ? mineralMotion(w, h, season, r)
      : inkMotion(w, h, season, r, daylight(settings.hour ?? 12) < 0.5, viewMonth(world, season))
  // Some image hosts ignore media queries inside an embedded SVG. Respect
  // the creator's reduced-motion setting even in those viewers.
  const still = settings.style !== 'mineral' && settings.reducedMotion === true
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="GitInk · ${id} · ${periodKey(world)} · ${Number(world.total)} contributions">
  <title>GitInk — ${id} / ${periodKey(world)} / ${Number(world.total)} contributions</title>
  <style>
  ${css}
  </style>
  <image xlink:href="${png}" width="${w}" height="${h}"/>
  ${still ? '' : marks}
</svg>`
}
