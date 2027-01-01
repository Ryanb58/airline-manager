import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Scan the finished build, including map tiles loaded by URL rather than imports.
const out = 'dist'
const assets = {}
async function scan(dir, prefix) {
  for (const file of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, file.name)
    const url = prefix + encodeURIComponent(file.name)
    if (file.isDirectory()) await scan(path, url + '/')
    else if (file.isFile() && url !== '/sw.js') {
      const digest = createHash('sha256').update(await readFile(path)).digest('base64')
      assets[url] = 'sha256-' + digest
    }
  }
}
await scan(out, '/')
if (!assets['/index.html']) throw new Error('Build the Airline Manager shell first')

const worker = `
const assets = ${JSON.stringify(assets, null, 2)}
const prefix = 'airline-manager-shell-'
const name = prefix + revision

// Atomic: a failed download or mixed release leaves the active cache intact.
self.addEventListener('install', event => {
  const requests = Object.entries(assets).map(([url, integrity]) =>
    new Request(url, { cache: 'reload', integrity }))
  event.waitUntil(caches.open(name).then(cache => cache.addAll(requests)))
})

// Do not skipWaiting: let every open session finish using its original build.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (!assets[path]) return
  event.respondWith(caches.match(path, { cacheName: name })
    .catch(() => undefined)
    .then(hit => hit || fetch(req)))
})
`
const version = createHash('sha256').update(worker).digest('hex').slice(0, 20)
await writeFile(join(out, 'sw.js'), `const revision = '${version}'\n${worker}`)
console.log(`Airline Manager ${version}: ${Object.keys(assets).length} offline assets`)
