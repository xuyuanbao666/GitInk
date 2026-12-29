// Produce a self-contained file that can run from file:// with the network disabled.
import { build } from 'vite'
import { studies } from '../src/art/impressions.js'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const bundle = await build({
  configFile: false,
  define: { 'import.meta.env.GITINK_PORTABLE': 'true' },
  base: './',
  build: {
    target: 'es2022',
    write: false,
    copyPublicDir: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const asset = (suffix) => bundle.output.find((o) => o.fileName.endsWith(suffix))
const data = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile(path)).toString('base64')
let html = String(asset('index.html').source)
const style = String(asset('.css').source)
let script = bundle.output.find((o) => o.type === 'chunk' && o.isEntry).code
const worker = bundle.output.find((o) => o.fileName.startsWith('assets/worker-'))
if (worker) {
  const name = worker.fileName.slice('assets/'.length)
  if (!script.includes(name)) throw new Error('Unexpected worker path')
  script = script.replaceAll(
    name,
    'data:text/javascript;base64,' + Buffer.from(worker.source).toString('base64'),
  )
}
const licenses = await Promise.all(
  [
    'LICENSE',
    'public/qr-LICENSE.txt',
    'public/fonts/Ink-OFL.txt',
    'public/fonts/Running-OFL.txt',
    'public/fonts/Cormorant-OFL.txt',
  ].map((file) => readFile(file, 'utf8')),
)
html = html
  .replace(/<script type="module"[^>]+><\/script>/g, '')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + style + '</style>')
  .replace(/<link rel="preload"[^>]+>/g, '')
  .replaceAll('./seal.svg', await data('public/seal.svg', 'image/svg+xml'))
for (const font of ['Ink', 'Running', 'Cormorant']) {
  html = html.replaceAll(
    '../fonts/' + font + '.ttf',
    await data('public/fonts/' + font + '.ttf', 'font/ttf'),
  )
}
const images = {}
for (const key of studies) images[key] = await data('public/ink/' + key + '.webp', 'image/webp')
const library =
  '<script type="application/json" id="brush-library">' + JSON.stringify(images) + '</script>'
const info = library + '<script type="text/plain" id="licenses">' + licenses.join('\n\n') + '</script>'
html = html.replace(
  '</body>',
  () =>
    info + '<script type="module">' + script.replaceAll('</script', '<\\/script') + '</script></body>',
)
if (/(?:href|src)="\.\//.test(html) || html.includes('../fonts/'))
  throw new Error('Relative dependency in portable bundle')
await mkdir('out', { recursive: true })
await writeFile('out/GitInk.html', html)
console.log('Portable page: out/GitInk.html · ' + Buffer.byteLength(html) + ' bytes')
