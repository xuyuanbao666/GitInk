#!/usr/bin/env node

import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { demoProfile } from '../src/data/demo.js'
import { parseProfile } from '../src/data/profile.js'
import { fetchProfile } from '../src/data/node.js'
import { validLogin, validYear } from '../src/data/profile.js'
import { createWorld } from '../src/world.js'
import { monthNumber, periodKey } from '../src/period.js'
import { paintBase } from '../src/art/landscape.js'
import { animate, inscription } from '../src/art/motion.js'
import { cardSvg } from '../src/art/card.js'

const help = [
  'GitInk • 码上山河',
  '',
  '  npm run paint -- --user octocat --year 2024 --output gitink.svg',
  '  npm run paint -- --demo --month 7 --output july.png',
  '  npm run paint -- --json profile.json --width 3840 --height 2160 --output wall.png',
  '',
  '  -u, --user LOGIN     Public GitHub login, or a fallback name for a local file',
  '  -y, --year YYYY      Calendar year (defaults to the current UTC year online)',
  '      --demo           Use the included offline snapshot (default with no source)',
  '      --json FILE      Read local daily counts, a saved profile or GitHub calendar HTML',
  '      --save-json FILE Save a reusable .json snapshot with the image',
  '  -o, --output FILE    Animated .svg or still .png (default gitink.svg)',
  '      --style NAME     ink or mineral (default ink)',
  '      --month M        Month 1–12. Omit for the whole year',
  '      --season NAME    spring, summer, autumn or winter (auto from contributions)',
  '      --hour NUMBER    Local scene hour, 0 through 24 (default 16.8 for a year, seasonal for a month)',
  '      --width PX       Image width, 320 through 4096 (default 1600)',
  '      --height PX      Image height, 128 through 4096 (default 40% of width)',
  '  -h, --help           Show this help',
  '',
  'For optional public repository metadata, set GITINK_TOKEN in the environment.',
  'The public calendar is always fetched from GitHub without credentials.',
].join('\n')

function dimensions(args) {
  const width = Number(args.width ?? 1600)
  const height = Number(args.height ?? Math.round(width * 0.4))
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 320 ||
    width > 4096 ||
    height < 128 ||
    height > 4096 ||
    width / height < 0.45 ||
    width / height > 3.25 ||
    width * height > 9_437_184
  ) {
    throw new Error(
      'Choose a supported image size, up to 9 megapixels and between 0.45 and 3.25 in aspect ratio.',
    )
  }
  const style = args.style ?? 'ink'
  if (!['ink', 'mineral'].includes(style)) throw new Error('Choose ink or mineral for --style.')
  const month = monthNumber(args.month)
  const season =
    args.season === undefined ? undefined : ['spring', 'summer', 'autumn', 'winter'].indexOf(args.season)
  if (season < 0) throw new Error('Choose spring, summer, autumn or winter for --season.')
  const h = args.hour ?? '16.8'
  if (!/^\d{1,2}(?:\.\d+)?$/.test(h) || Number(h) > 24)
    throw new Error('Choose an hour between 0 and 24.')
  return {
    width,
    height,
    settings: { style, season, hour: args.hour === undefined ? undefined : Number(h) },
    month,
  }
}

async function readProfile(args) {
  const user = args.user === undefined ? undefined : validLogin(args.user)
  const year = args.year === undefined ? undefined : validYear(args.year)
  if (args.demo && (user || args.json)) throw new Error('Choose a file, a GitHub user or --demo.')
  if (args.json !== undefined) {
    const info = await stat(args.json)
    if (!info.isFile() || info.size > 4 * 1024 * 1024)
      throw new Error('Use a calendar file up to 4 MiB.')
    const profile = parseProfile(await readFile(args.json, 'utf8'), user, year)
    if (user && profile.login.toLowerCase() !== user.toLowerCase())
      throw new Error('The profile and --user logins differ.')
    return profile
  }
  if (user) return fetchProfile(user, year, { token: process.env.GITINK_TOKEN })
  if (year && year !== demoProfile.year) throw new Error('Use --user or --json to select another year.')
  return demoProfile
}

async function paint(profile, opts, extension) {
  const { createCanvas, GlobalFonts, loadImage } = await import('@napi-rs/canvas')
  const world = createWorld(profile, opts.month)
  opts.settings.season ??= world.scene.season
  opts.settings.hour ??= world.scene.hour
  if (opts.settings.style !== 'mineral') {
    const { brew, registerInk, studiesFor } = await import('../src/art/impressions.js')
    for (const key of studiesFor(world, opts.settings)) {
      const src = await loadImage(
        fileURLToPath(new URL('../public/ink/' + key + '.webp', import.meta.url)),
      )
      registerInk(key, brew(src, createCanvas, key))
    }
  }
  const fontDir = fileURLToPath(new URL('../public/fonts/', import.meta.url))
  for (const family of ['Ink', 'Running', 'Cormorant']) {
    if (!GlobalFonts.registerFromPath(join(fontDir, family + '.ttf'), family)) {
      throw new Error('Could not load the bundled ' + family + ' typeface.')
    }
  }

  const { width, height, settings } = opts
  const base = createCanvas(width, height)
  const geometry = paintBase(base, world, settings)
  const image = createCanvas(width, height)
  const ctx = image.getContext('2d')
  animate(ctx, base, world, settings, geometry, 0)
  inscription(ctx, width, height, world, settings, { title: true, signature: true })
  const bytes = image.toBuffer('image/png')
  if (extension === '.png') return bytes
  const png = 'data:image/png;base64,' + bytes.toString('base64')
  return cardSvg({ world, settings, width, height, png })
}

// In Actions, allow only normal path components below the caller's checked-out workspace.
// Inspect each directory before entering it so a symlink cannot redirect later mkdir calls.
async function actionTarget(name) {
  const parts = name.split('/')
  if (parts.length > 16 || parts.some((s) => !/^[\p{L}\p{N}][\p{L}\p{N}._-]{0,127}$/u.test(s))) {
    throw new Error('Use a relative output path such as assets/gitink.svg.')
  }
  const filename = parts.pop()
  let dir = await realpath(process.env.GITHUB_WORKSPACE)
  for (const part of parts) {
    dir = join(dir, part)
    try {
      await mkdir(dir)
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
    if (!(await lstat(dir)).isDirectory()) throw new Error('Output directory cannot be a symlink.')
  }
  return join(dir, filename)
}

async function publish(filename, data) {
  const existing = await lstat(filename).catch((error) => {
    if (error.code !== 'ENOENT') throw error
  })
  if (existing && !existing.isFile()) throw new Error('Choose a regular output file.')
  const directory = dirname(filename)
  await mkdir(directory, { recursive: true })
  const temp = join(directory, '.gitink-' + randomUUID() + '.tmp')
  try {
    await writeFile(temp, data, { flag: 'wx' })
    await rename(temp, filename)
  } catch (error) {
    if (error.code !== 'EEXIST') await unlink(temp).catch(() => {})
    throw error
  }
}

async function main() {
  const { values: args } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      user: { type: 'string', short: 'u' },
      year: { type: 'string', short: 'y' },
      month: { type: 'string' },
      demo: { type: 'boolean' },
      json: { type: 'string' },
      'save-json': { type: 'string' },
      output: { type: 'string', short: 'o', default: 'gitink.svg' },
      style: { type: 'string' },
      season: { type: 'string' },
      hour: { type: 'string' },
      width: { type: 'string' },
      height: { type: 'string' },
    },
  })
  if (args.help) return console.log(help)
  const opts = dimensions(args)
  const extension = extname(args.output).toLowerCase()
  if (!['.png', '.svg'].includes(extension)) throw new Error('Output must end in .svg or .png.')
  const inAction = process.env.GITINK_IN_ACTION === 'true'
  const save = args['save-json']
  if (inAction && (save !== undefined || args.json !== undefined))
    throw new Error('File imports and snapshot exports are CLI-only options.')
  if (
    save !== undefined &&
    (extname(save).toLowerCase() !== '.json' || (args.json && resolve(args.json) === resolve(save)))
  )
    throw new Error('Choose a separate .json file for --save-json.')
  const output = inAction ? await actionTarget(args.output) : resolve(args.output)
  if (args.json && resolve(args.json) === output)
    throw new Error('Choose an output separate from the input.')
  const profile = await readProfile(args)
  const data = await paint(profile, opts, extension)
  await publish(output, data)
  if (save) await publish(resolve(save), JSON.stringify(profile, null, 2) + '\n')
  const { login, source, warnings } = profile
  const scoped = createWorld(profile, opts.month)
  const year = periodKey(scoped),
    total = scoped.total
  console.log('GitInk • @' + login + ' • ' + year + ' • ' + total + ' contributions • ' + source)
  if (warnings.length) console.warn('Optional metadata • ' + warnings.join(', '))
  console.log('Wrote ' + JSON.stringify(args.output) + ' (' + opts.width + ' × ' + opts.height + ')')
}

main().catch((error) => {
  console.error('GitInk • ' + error.message)
  process.exitCode = 1
})
