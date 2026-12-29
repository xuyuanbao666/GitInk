// Network-free smoke checks for the Vite production build and single-file edition.
// Set BROWSER_PATH to use a system Chromium executable.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4187, strictPort: true } })
const origin = 'http://127.0.0.1:4187/'
const installed = process.env.BROWSER_PATH
const options = installed
  ? { executablePath: installed }
  : { channel: process.platform === 'win32' ? 'msedge' : 'chrome' }
let browser
try {
  browser = await chromium.launch({
    ...options,
    headless: true,
    args: process.env.CI
      ? ['--enable-unsafe-swiftshader', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing']
      : [],
  })
  for (const entry of [
    { width: 1366, height: 768, lang: 'zh', url: origin },
    { width: 375, height: 812, lang: 'en', url: origin },
    { width: 1200, height: 820, lang: 'en', url: pathToFileURL(resolve('out/GitInk.html')).href },
  ]) {
    const portable = entry.url.startsWith('file:')
    const mobile = entry.width < 600
    const page = await browser.newPage({
      viewport: { width: entry.width, height: entry.height },
      locale: entry.lang,
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: process.env.CI ? 0.75 : 1,
      offline: portable,
    })
    const errors = []
    page.setDefaultTimeout(process.env.CI ? 90000 : 30000)
    console.log('Checking', entry.width, entry.height, portable ? 'offline' : 'web')
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text().slice(0, 250))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith(origin)) errors.push(r.url())
    })
    const click = (q) => page.locator(q).click()
    await page.goto(entry.url)
    await page.waitForSelector('#app.ready')
    await page.waitForFunction(
      () =>
        document.getElementById('warming').getBoundingClientRect().width === 0 ||
        getComputedStyle(document.getElementById('warming')).visibility === 'hidden',
    )
    assert.equal(await page.textContent('#owner'), '@xuyuanbao666')
    await click('#peakPin')
    assert.match(await page.textContent('#peakValue'), /188/)
    await click('#forward')
    assert.match(await page.textContent('#peakValue'), /^4\D/)
    await click('#summary')
    assert.equal(await page.locator('#weekSelect option').count(), 7)
    await click('#dismiss')
    await click('#time')
    await click('[data-hour="22"]')
    await click('#time')
    await click('[data-season="3"]')
    assert.equal(await page.locator('#app.night').count(), 1)
    assert.equal(await page.getAttribute('[data-season="3"]', 'aria-pressed'), 'true')
    const boxes = await page.evaluate(() =>
      ['summary', 'seasons', 'fly', 'share', 'time'].map((id) => {
        const e = document.getElementById(id),
          r = e.getBoundingClientRect()
        return { id, x: r.left, right: r.right, y: r.top, bottom: r.bottom }
      }),
    )
    for (const b of boxes)
      assert(
        b.x >= -1 && b.right <= entry.width + 1 && b.y >= 0 && b.bottom <= entry.height + 1,
        JSON.stringify(b),
      )
    const [info, chooser, fly] = boxes
    assert(info.right <= fly.x + 1)
    assert(chooser.right <= fly.x + 1 || chooser.y >= fly.bottom - 1)
    if (!mobile && !portable) {
      await click('#share')
      console.log('Rendering profile SVG')
      const download = page.waitForEvent('download')
      await click('[data-do="card"]')
      const svg = await readFile(await (await download).path(), 'utf8')
      assert.match(svg, /data:image\/png;base64,/)
      await page.locator('#saved-preview').evaluate((img) => img.decode())
      await click('#dismiss')
    }
    if (portable || mobile) {
      const flight = await page.evaluate(() =>
        Boolean(document.createElement('canvas').getContext('webgl2')),
      )
      if (flight) {
        console.log('Testing WebGL 2 controls')
        await click('#fly')
        await page.waitForSelector('#app.flying')
        await page.keyboard.press('h')
        assert(!(await page.locator('#steer').isVisible()))
        await page.keyboard.press('h')
        await page.keyboard.down('ArrowRight')
        await page.waitForSelector('#auto[aria-pressed="false"]')
        await page.keyboard.up('ArrowRight')
        await click('#auto')
        await click('#fPause')
        await click('#land')
        await page.waitForSelector('#painting:visible')
        assert.equal(await page.locator('#sky canvas').count(), 0)
      } else console.log('No WebGL2 on this runner, skipping interactive flight')
    }
    await click('#more')
    const picker = page.waitForEvent('filechooser')
    await click('[data-do=import]')
    await (
      await picker
    ).setFiles({
      name: 'local.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          login: 'quiet',
          year: 2024,
          through: '2024-01-02',
          days: [{ date: '2024-01-02', count: 0 }],
        }),
      ),
    })
    await page.waitForFunction(() => document.getElementById('owner').textContent === '@quiet')
    await click('#summary')
    assert((await page.locator('#cal').boundingBox()).height < 100)
    assert.equal(await page.locator('#weekSelect').count(), 0)
    await click('#dismiss')
    await click('#share')
    assert.equal(await page.locator('[data-do=linkFly]').count(), 0)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(
      'PASS',
      portable ? 'single file' : entry.url,
      entry.width + 'x' + entry.height,
      entry.lang,
    )
  }
} finally {
  await browser?.close()
  await server.close()
}
