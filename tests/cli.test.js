import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../cli/paint.js', import.meta.url))

function fixture(t) {
  const base = resolve(tmpdir())
  const dir = mkdtempSync(join(base, 'gitink-cli-'))
  t.after(() => {
    assert.equal(dirname(dir), base)
    rmSync(dir, { recursive: true, force: true })
  })
  const file = (name) => join(dir, name)
  const run = (args, { error = false, action = false } = {}) => {
    const env = {
      ...process.env,
      GITINK_IN_ACTION: String(action),
      GITHUB_WORKSPACE: dir,
      GITINK_TOKEN: '',
    }
    const p = spawnSync(process.execPath, [script, ...args], {
      cwd: dir,
      env,
      encoding: 'utf8',
      timeout: 30_000,
      windowsHide: true,
    })
    if (p.error) throw p.error
    assert.equal(p.status, error ? 1 : 0, p.stderr || p.stdout)
    return p
  }
  return { run, file }
}

test('CLI is independent of cwd and reproduces an SVG frame as PNG from saved JSON', (t) => {
  const { run, file } = fixture(t)
  const options = ['--width', '720', '--height', '288', '--season', 'winter', '--hour', '20']
  run(['--demo', ...options, '-o', 'assets/card.svg', '--save-json', 'profile.json'])
  const svg = readFileSync(file('assets/card.svg'), 'utf8')
  assert.match(svg, /<svg\b/)
  assert.match(svg, /@keyframes/)
  assert.match(svg, /prefers-reduced-motion/)
  assert.match(svg, /xuyuanbao666/)
  assert.doesNotMatch(
    svg.replace(/data:image\/png;base64,[a-z0-9+/=]+/gi, ''),
    /<script\b|\b(?:href|src)="https?:|NaN|Infinity/,
  )
  const png = Buffer.from(svg.match(/data:image\/png;base64,([a-z0-9+/=]+)/i)[1], 'base64')
  assert.equal(png.readUInt32BE(0), 0x89504e47)
  assert.equal(png.readUInt32BE(16), 720)
  assert.equal(png.readUInt32BE(20), 288)
  run(['--json', 'profile.json', ...options, '--style', 'ink', '--output', 'still.png'])
  assert.deepEqual(readFileSync(file('still.png')), png)
  run(['--demo', ...options, '--style=mineral', '--output=mineral.png'], { action: true })
  const mineral = readFileSync(file('mineral.png'))
  assert.equal(mineral.readUInt32BE(0), 0x89504e47)
  assert.ok(!mineral.equals(png), 'mineral should differ from the default ink painting')
})

test('a monthly Action can render a single month and keep a year of data for later use', (t) => {
  const { run, file } = fixture(t)
  const july = ['--demo', '--width=480', '--month=07']
  const { stdout } = run(july, { action: true })
  assert.match(stdout, /2026-07.*188 contributions/)
  const svg = readFileSync(file('gitink.svg'), 'utf8')
  assert.match(svg, /2026-07.*188 contributions/)
  run([...july, '--season=summer', '--save-json=all.json', '--output=summer.svg'])
  assert.equal(readFileSync(file('summer.svg'), 'utf8'), svg)
  assert.equal(JSON.parse(readFileSync(file('all.json'), 'utf8')).total, 451)
  writeFileSync(
    file('partial.json'),
    JSON.stringify({ through: '2024-04-25', days: [{ date: '2024-01-01', count: 1 }] }),
  )
  assert.match(run(['--json=partial.json', '--month=5'], { error: true }).stderr, /calendar cutoff/)
})

test('a zero-contribution year renders without fake activity', (t) => {
  const { run, file } = fixture(t)
  writeFileSync(
    file('zero.json'),
    JSON.stringify({ login: 'quiet-user', days: [{ date: '2024-01-01', count: 0 }] }),
  )
  const runResult = run(['--json', 'zero.json', '--width', '480'])
  assert.match(runResult.stdout, /quiet-user.*2024.*0 contributions/)
  const svg = readFileSync(file('gitink.svg'), 'utf8')
  assert.match(svg, /quiet-user/)
  assert.doesNotMatch(svg.replace(/data:image\/png;base64,[a-z0-9+/=]+/gi, ''), /NaN|Infinity/)
})

test('bad input never clobbers an existing output', (t) => {
  const { run, file } = fixture(t)
  writeFileSync(file('gitink.svg'), 'existing')
  writeFileSync(file('bad.json'), '{')
  const invalid = [
    ['--demo', '--user', 'example'],
    ['--hour', '25'],
    ['--month', '0'],
    ['--month=13'],
    ['--width', '4097'],
    ['--season', 'invalid'],
    ['--style', 'invalid'],
    ['--style='],
    ['--output', 'foo.txt'],
    ['--json', 'bad.json'],
    ['--json', 'bad.json', '--save-json', 'bad.json'],
  ]
  for (const args of invalid) run(args, { error: true })
  assert.equal(readFileSync(file('gitink.svg'), 'utf8'), 'existing')
  assert.equal(readFileSync(file('bad.json'), 'utf8'), '{')
})

test('composite action mode accepts nested paths and blocks escapes, symlinks and output injection', (t) => {
  const { run, file } = fixture(t)
  for (const output of [
    '../escape.svg',
    '/absolute.svg',
    './.git/config.svg',
    'a\\b.svg',
    'test\nother=bad.svg',
  ]) {
    run(['--demo', '--output', output], { action: true, error: true })
  }
  run(['--demo', '--width', '480', '--output', 'images/example.png'], { action: true })
  assert.ok(existsSync(file('images/example.png')))
  symlinkSync(file('images'), file('alias'), process.platform === 'win32' ? 'junction' : 'dir')
  run(['--demo', '--output', 'alias/unexpected.svg'], { action: true, error: true })
  assert.equal(existsSync(file('images/unexpected.svg')), false)
})
