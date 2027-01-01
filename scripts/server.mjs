import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { extname, join, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGzip } from 'node:zlib'

const root = await realpath('dist')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
}

createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", "object-src 'none'", "base-uri 'none'",
    "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:",
    "img-src 'self' data: blob:", "media-src 'self' data: blob:",
    "font-src 'self' data:", "connect-src 'self' blob: data:",
  ].join('; '))
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
  }

  try {
    const url = decodeURIComponent(req.url.split('?')[0])
    if (!url.startsWith('/') || /[\\\x00-\x1f]/.test(url) || url.split('/').some(p => p.startsWith('.'))) {
      return res.writeHead(400).end()
    }
    const path = await realpath(join(root, url === '/' ? 'index.html' : url))
    if (!path.startsWith(root + sep)) return res.writeHead(404).end()
    const info = await stat(path)
    if (!info.isFile()) return res.writeHead(404).end()
    const type = types[extname(path)] ?? 'application/octet-stream'
    res.setHeader('Content-Type', type)
    if (/^\/assets\/[^/]+-[\w-]{8}\.\w+$/.test(url)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    }
    const compressible = info.size > 1024 && /^(text\/|application\/.*json|image\/svg)/.test(type)
    if (compressible) res.setHeader('Vary', 'Accept-Encoding')
    const gzip = compressible && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] ?? '')
    if (gzip) res.setHeader('Content-Encoding', 'gzip')
    else res.setHeader('Content-Length', info.size)
    if (req.method === 'HEAD') return res.end()
    const file = createReadStream(path)
    if (gzip) await pipeline(file, createGzip(), res)
    else await pipeline(file, res)
  } catch (error) {
    if (res.headersSent) return res.destroy()
    res.writeHead(error instanceof URIError ? 400 : 404).end()
  }
}).listen(Number(process.env.PORT || 8000), '0.0.0.0', function () {
  console.log(`Airline Manager listening on port ${this.address().port}`)
})
