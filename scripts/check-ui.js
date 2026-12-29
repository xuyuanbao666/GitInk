// Network-free smoke checks for the Vite production build and single-file edition.
// Set BROWSER_PATH to use a system Chromium executable.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { demoProfile } from '../src/data/demo.js'
import { studies } from '../src/art/impressions.js'

// 2015 and 2026 start on the same weekday. Use a complete past year so the
// browser test is independent of the runner clock and external services.
const counts = Object.fromEntries(demoProfile.days.map((d) => [d.date.slice(5), d.count]))
const visitor = {
  login: 'test-visitor',
  year: 2015,
  days: Array.from({ length: 365 }, (_, i) => {
    const date = new Date(Date.UTC(2015, 0, i + 1)).toISOString().slice(0, 10)
    return { date, count: counts[date.slice(5)] || 0 }
  }),
}

// A blank canvas can return a 2D context. Sample a row of the scene to check for ink and movement.
function readFlightFrame(canvas) {
  const ctx = canvas.getContext('2d')
  if (!(ctx instanceof CanvasRenderingContext2D)) throw new Error('Expected a Canvas 2D flight')
  const { data } = ctx.getImageData(0, Math.floor(canvas.height / 2), canvas.width, 1)
  return Array.from(new Uint32Array(data.buffer))
}

async function checkFlight(page, mobile) {
  const press = (q) => (mobile ? page.locator(q).tap() : page.locator(q).click())
  const sky = page.locator('#sky canvas')
  const focus = page.locator('#flightFocus')
  const pauseLabel = () => page.getAttribute('#fPause', 'aria-label')
  console.log('Testing Canvas 2D flight')
  await press('#fly')
  await page.waitForSelector('#app.flying')
  await sky.waitFor({ state: 'visible' })
  const cruising = await sky.evaluate(readFlightFrame)
  await page.waitForFunction((initial) => {
    const canvas = document.querySelector('#sky canvas')
    const ctx = canvas.getContext('2d')
    const row = ctx.getImageData(0, Math.floor(canvas.height / 2), canvas.width, 1)
    return new Uint32Array(row.data.buffer).some((v, i) => v !== initial[i])
  }, cruising)
  await page.keyboard.press('h')
  assert(!(await page.locator('#flightbar').isVisible()))
  assert(!(await page.locator('#steer').isVisible()))
  await page.keyboard.press('h')
  await page.keyboard.down('ArrowRight')
  await page.waitForSelector('#auto[aria-pressed="false"]')
  await page.keyboard.up('ArrowRight')
  await press('#auto')
  assert.equal(await page.getAttribute('#auto', 'aria-pressed'), 'true')
  if (mobile) {
    // Hold an off-centre touch until a frame processes the joystick input.
    const stick = await page.locator('#steer').boundingBox()
    assert(stick, 'Touch joystick missing')
    const session = await page.context().newCDPSession(page)
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: stick.x + stick.width * 0.8, y: stick.y + stick.height / 2 }],
    })
    await page.waitForSelector('#auto[aria-pressed="false"]')
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await session.detach()
    await press('#auto')
    assert.equal(await page.getAttribute('#auto', 'aria-pressed'), 'true')
  }
  const playing = await pauseLabel()
  await press('#fPause')
  const paused = await pauseLabel()
  assert.notEqual(paused, playing)
  const initial = await focus.textContent()
  const frame = await sky.evaluate(readFlightFrame)
  assert(new Set(frame).size > 8, 'Flight canvas is blank')
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  assert.deepEqual(await sky.evaluate(readFlightFrame), frame, 'Flight moved while paused')
  await press('#fnext')
  assert.notEqual(await focus.textContent(), initial)
  assert.notDeepEqual(await sky.evaluate(readFlightFrame), frame, 'Next peak did not repaint')
  await press('#fprev')
  assert.equal(await focus.textContent(), initial)
  assert.equal(await pauseLabel(), paused)
  await press('#fPause')
  assert.equal(await pauseLabel(), playing)
  await press('#land')
  await page.waitForSelector('#painting:visible')
  assert.equal(await sky.count(), 0)
}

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
    args: ['--disable-webgl', '--disable-gpu'],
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
    const artSheets = new Set()
    page.on('response', (response) => {
      if (response.ok() && response.url().includes('/ink/'))
        artSheets.add(response.url().split('/').pop())
    })
    page.setDefaultTimeout(process.env.CI ? 90000 : 30000)
    console.log('Checking', entry.width, entry.height, portable ? 'offline' : 'web')
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.location().url !== calendarURL)
        console.error(msg.text().slice(0, 250))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    const apiCalls = []
    const calendarURL = 'https://github-contributions-api.jogruber.de/v4/test-visitor?y=2015'
    const reposURL =
      'https://api.github.com/users/test-visitor/repos?type=owner&per_page=100&sort=updated'
    let failLookup = true
    if (!portable) {
      await page.route(
        (url) => url.href === calendarURL,
        (r) =>
          r.fulfill({
            status: failLookup ? 404 : 200,
            json: visitor,
            headers: { 'Access-Control-Allow-Origin': '*' },
          }),
      )
      await page.route(
        (url) => url.href === reposURL,
        (r) => r.fulfill({ json: [], headers: { 'Access-Control-Allow-Origin': '*' } }),
      )
    }
    page.on('request', (r) => {
      if (!portable && [calendarURL, reposURL].includes(r.url())) apiCalls.push(r.url())
      else if (/^https?:/.test(r.url()) && !r.url().startsWith(origin)) errors.push(r.url())
    })
    const click = (q) => page.locator(q).click()
    await page.goto(entry.url)
    await page.waitForSelector('#app.ready')
    console.log('Checking blank entry and visitor-only lookups')
    const checkEntry = async () => {
      await page.waitForSelector('#app.entry #username')
      assert.equal(await page.inputValue('#username'), '')
      assert.equal(await page.inputValue('#login'), '')
      assert.equal(await page.textContent('#owner'), '')
      assert.equal(await page.textContent('#profileName'), '')
      assert(!(await page.isVisible('#recap')))
      assert(!(await page.isVisible('#downloadAlbum')))
      assert(!(await page.isVisible('#pickAccount')))
      assert.doesNotMatch(await page.innerText('body'), /xuyuanbao666/i)
      assert(!new URL(page.url()).searchParams.has('user'))
    }
    await checkEntry()
    await click('#generate')
    await page.waitForSelector('#entryStatus.problem')
    await page.fill('#username', 'not a valid login')
    await page.press('#username', 'Enter')
    await page.waitForSelector('#entryStatus.problem')
    assert.deepEqual(apiCalls, [])
    if (portable) {
      const pick = page.waitForEvent('filechooser')
      await click('#importCalendar')
      await (
        await pick
      ).setFiles({
        name: 'visitor.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(visitor)),
      })
    } else {
      await page.fill('#username', '@test-visitor')
      await page.selectOption('#entryYear', '2015')
      await click('#generate')
      await page.waitForSelector('#entryStatus.problem')
      assert(!(await page.isVisible('#recap')))
      assert(!(await page.isVisible('#downloadAlbum')))
      assert.equal(await page.inputValue('#username'), '@test-visitor')
      assert.equal(await page.textContent('#owner'), '')
      failLookup = false
      await page.press('#username', 'Enter')
    }
    await page.waitForSelector('#app.ready:not(.entry) #reportShare:enabled')
    assert.equal(await page.textContent('#owner'), '@test-visitor')
    if (!portable) {
      assert.equal(new URL(page.url()).searchParams.get('user'), 'test-visitor')
      assert.equal(apiCalls.filter((u) => u === calendarURL).length, 2)
    }
    const callsAfterLookup = apiCalls.length
    if (portable) {
      const embedded = await page.evaluate(() =>
        Object.values(JSON.parse(document.getElementById('brush-library').textContent)),
      )
      assert.equal(embedded.length, studies.length)
      assert(embedded.every((src) => src.startsWith('data:image/webp;base64,')))
    } else assert(artSheets.has('crags.webp') && artSheets.has('banks.webp'))
    await click('#more')
    await click('[data-do=mount]')
    assert(await page.locator('#app.clear.gallery .calligraphy').isVisible())
    assert(!(await page.locator('#header').isVisible()))
    await page.locator('#painting').click({ position: { x: 45, y: 102 } })
    assert(await page.locator('#header').isVisible())
    console.log('Checking year, month, calendar and summary PNG')
    assert(await page.locator('#recap').isVisible())
    assert.equal(await page.locator('#periods button').count(), 13)
    const summaryValues = () => page.locator('#openCalendar b').allTextContents()
    assert.deepEqual(await summaryValues(), ['451', '20', '6'])
    assert.match(await page.textContent('#reviewLine'), /42%/)
    assert.equal(await page.getAttribute('[data-season="1"]', 'aria-pressed'), 'true')
    assert.equal(
      new Set(
        await page
          .locator('[data-month]:not([data-month="0"])')
          .evaluateAll((items) => items.map((el) => el.title.split(' · ').at(-1))),
      ).size,
      12,
    )
    await click('[data-month="9"]')
    await page.waitForSelector('#reportShare:enabled')
    assert(await page.locator('#app.night').count())
    await click('[data-month="0"]')
    await page.waitForSelector('#reportShare:enabled')
    assert.equal(await page.locator('#app.night').count(), 0)
    assert.deepEqual(await summaryValues(), ['451', '20', '6'])
    await click('#pickAccount')
    assert.equal(await page.inputValue('#editor input'), 'test-visitor')
    assert.equal(await page.inputValue('#editor select'), '2015')
    await click('#dismiss')
    await click('[data-month="7"]')
    assert.deepEqual(await summaryValues(), ['188', '3', '3'])
    assert.match(await page.textContent('#reviewLine'), /114/)
    assert.equal(await page.textContent('#hhmm'), '11:12')
    await click('#more')
    await click('[data-do=guide]')
    assert.match(await page.textContent('#inside'), /荷风|Lotus breeze/)
    await click('#dismiss')
    assert.equal(await page.getAttribute('[data-season="1"]', 'aria-pressed'), 'true')
    if (!portable) assert.equal(new URL(page.url()).searchParams.get('month'), '7')
    console.log('Downloading the twelve-month sheet from July')
    const sameView = page.url()
    const sameCalls = apiCalls.length
    const albumDownload = page.waitForEvent('download', { timeout: 120000 })
    await click('#downloadAlbum')
    const sheet = await albumDownload
    assert.equal(sheet.suggestedFilename(), 'GitInk-test-visitor-2015-12-months.jpg')
    const jpeg = await readFile(await sheet.path())
    assert.equal(jpeg.readUInt16BE(0), 0xffd8)
    assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9)
    const dimensions = await page.locator('#albumPreview #saved-preview').evaluate(async (img) => {
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    })
    assert.deepEqual(dimensions, [2668, 2178])
    assert.equal(await page.getAttribute('#saveAlbum', 'download'), sheet.suggestedFilename())
    await click('#dismiss')
    assert.equal(page.url(), sameView)
    assert.equal(apiCalls.length, sameCalls)
    assert.deepEqual(await summaryValues(), ['188', '3', '3'])
    assert.equal(await page.getAttribute('[data-month="7"]', 'aria-pressed'), 'true')
    await click('#openCalendar')
    assert.equal(await page.locator('#cal.monthCalendar button').count(), 31)
    assert.equal(await page.locator('#cal .record').textContent(), '9')
    await click('#cal button.record')
    assert.match(await page.textContent('#detailDay'), /2015-07-09.*114/)
    await click('#dismiss')
    await click('#reportShare')
    await page.locator('#saved-preview').evaluate((img) => img.decode())
    assert(await page.locator('[data-do="album"]').isVisible())
    const savePng = page.waitForEvent('download')
    await click('#saveReview')
    const result = await savePng
    assert.match(result.suggestedFilename(), /2015-07-recap\.png$/)
    const png = await readFile(await result.path())
    assert.deepEqual(
      [png.readUInt32BE(0), png.readUInt32BE(16), png.readUInt32BE(20)],
      [0x89504e47, 1440, 1980],
    )
    await click('#dismiss')
    await click('[data-month="1"]')
    assert.deepEqual(await summaryValues(), ['0', '0', '0'])
    await click('#openCalendar')
    assert.equal(await page.locator('#cal .record,#weekSelect').count(), 0)
    await click('#dismiss')
    await click('[data-month="0"]')
    assert.deepEqual(await summaryValues(), ['451', '20', '6'])
    if (!portable) assert(!new URL(page.url()).searchParams.has('month'))
    const recapHeight = await page.locator('#painting').evaluate((c) => c.height)
    await click('#openPainting')
    await page.waitForFunction((h) => document.getElementById('painting').height !== h, recapHeight)
    const restored = await page.evaluate(() => {
      document.getElementById('readReview').click()
      return document.getElementById('painting').height
    })
    assert.equal(
      restored,
      recapHeight,
      'Recap did not restore at its original aspect ratio on the first frame',
    )
    await click('#openPainting')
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
    await checkFlight(page, mobile)
    if (!portable) assert.equal(artSheets.size, studies.length)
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
    await click('#dismiss')
    await click('#readReview')
    assert.equal(await page.locator('#periods button:disabled').count(), 11)
    await click('[data-month="1"]')
    await click('#openCalendar')
    assert.equal(await page.locator('#cal.monthCalendar button').count(), 2)
    await click('#dismiss')
    await click('#reportShare')
    assert.equal(await page.locator('#linkReview').count(), 0)
    await click('#dismiss')
    await click('#home')
    await checkEntry()
    assert.equal(apiCalls.length, callsAfterLookup)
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
