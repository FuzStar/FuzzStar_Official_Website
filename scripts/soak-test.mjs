#!/usr/bin/env node
// 老化测试：本地静态服务器并发压测 dist 产物，检查错误与内存增长。
import http from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')
const durationMs = Math.max(1000, Number(process.env.SOAK_MS || 8000))
const concurrency = Math.max(1, Math.min(64, Number(process.env.SOAK_CONCURRENCY || 24)))
const routes = [
  '/', '/about/', '/news/', '/community-rules/', '/guestbook/',
  '/minecraft/', '/minecraft/docs/', '/minecraft/bans/', '/admin/guestbook/', '/404.html',
]
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
}

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    let rel = decodeURIComponent(url.pathname)
    if (rel.endsWith('/')) rel += 'index.html'
    let file = resolve(dist, `.${rel}`)
    if (!file.startsWith(dist + sep)) { res.writeHead(403); res.end('forbidden'); return }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) file = join(dist, '404.html')
    const body = readFileSync(file)
    const status = file.endsWith(`${sep}404.html`) && rel !== '/404.html' ? 404 : 200
    res.writeHead(status, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Content-Length': body.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    res.end(body)
  } catch {
    res.writeHead(500); res.end('error')
  }
})

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
const address = server.address()
const base = `http://127.0.0.1:${address.port}`
const rssStart = process.memoryUsage().rss
let requests = 0
let errors = 0
const started = Date.now()
const deadline = started + durationMs
const controller = new AbortController()

async function worker(id) {
  let i = id
  while (Date.now() < deadline) {
    const route = routes[i++ % routes.length]
    try {
      const res = await fetch(base + route, { signal: controller.signal })
      await res.arrayBuffer()
      if (res.status !== 200 && !(route === '/404.html' && res.status === 404)) errors++
    } catch {
      errors++
    }
    requests++
  }
}

await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)))
controller.abort()
server.close()
await new Promise((r) => setTimeout(r, 50))
const rssEnd = process.memoryUsage().rss
const rssGrowthMb = Math.max(0, (rssEnd - rssStart) / 1024 / 1024)
const seconds = ((Date.now() - started) / 1000).toFixed(1)
console.log(`Soak test finished: ${requests} requests in ${seconds}s, ${errors} errors, RSS growth ${rssGrowthMb.toFixed(1)} MB (concurrency ${concurrency})`)
if (errors > 0) process.exit(1)
if (requests < 50) { console.error('Soak test too few requests'); process.exit(1) }
if (rssGrowthMb > 128) { console.error('Soak test RSS growth exceeded 128 MB'); process.exit(1) }
