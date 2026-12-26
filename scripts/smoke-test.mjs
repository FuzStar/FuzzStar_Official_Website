#!/usr/bin/env node
// 半成品冒烟：验证构建产物、关键路由 HTML、分享卡壳、安全头与版本水印。
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')
const failures = []
const check = (cond, msg) => { if (!cond) failures.push(msg) }

const requiredFiles = [
  'index.html', '404.html', '_headers', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest',
  'feed.xml', 'mc-feed.xml', 'theme-init.js', 'og-image.png',
  'about/index.html', 'members/index.html', 'news/index.html', 'friends/index.html', 'join/index.html',
  'charter/index.html', 'community-rules/index.html', 'help/index.html', 'status/index.html',
  'gallery/index.html', 'terms/index.html', 'guestbook/index.html', 'admin/guestbook/index.html',
  'minecraft/index.html', 'minecraft/docs/index.html', 'minecraft/news/index.html',
  'minecraft/guide/index.html', 'minecraft/changelog/index.html', 'minecraft/rules/index.html',
  'minecraft/join/index.html', 'minecraft/bans/index.html',
]
for (const rel of requiredFiles) {
  const full = join(dist, rel)
  check(existsSync(full) && statSync(full).size > 0, `missing build artifact: ${rel}`)
}

const metaRe = (name) => new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`, 'i')
const shellFiles = ['index.html', 'about/index.html', 'guestbook/index.html', 'admin/guestbook/index.html', '404.html']
for (const rel of shellFiles) {
  const full = join(dist, rel)
  if (!existsSync(full)) continue
  const html = readFileSync(full, 'utf8')
  check(/<title>[^<]+<\/title>/.test(html), `${rel}: missing title`)
  check(/<html\b[^>]*\bdata-build="[^"]+"/.test(html), `${rel}: missing data-build watermark`)
  check(metaRe('build-version').test(html), `${rel}: missing build-version meta`)
  check(metaRe('build-id').test(html), `${rel}: missing build-id meta`)
  check(/<meta\s+name="build-requirement"\s+content="FSW-2026-12-26-01"/.test(html), `${rel}: missing requirement meta`)
  check(html.includes('src="/theme-init.js"'), `${rel}: theme-init external script missing`)
  check(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html), `${rel}: inline executable script found`)
  if (rel.includes('admin/') || rel === '404.html') {
    check(/name="robots"\s+content="noindex/i.test(html), `${rel}: missing noindex`)
  } else {
    check(/rel="canonical"\s+href="https:\/\/fuzstar\.org\//.test(html), `${rel}: missing canonical`)
  }
}

const headers = readFileSync(join(dist, '_headers'), 'utf8')
check(headers.includes('Content-Security-Policy'), '_headers missing CSP')
check(headers.includes('frame-ancestors \'none\''), '_headers CSP missing frame-ancestors')
check(headers.includes('/admin/*') && headers.includes('X-Robots-Tag: noindex'), '_headers admin noindex missing')

const guestbook = readFileSync(join(root, 'src/pages/Guestbook.tsx'), 'utf8')
const admin = readFileSync(join(root, 'src/pages/admin/GuestbookAdmin.tsx'), 'utf8')
check(!guestbook.includes('dangerouslySetInnerHTML'), 'Guestbook.tsx must render messages as text nodes')
check(!admin.includes('dangerouslySetInnerHTML'), 'GuestbookAdmin.tsx must render messages as text nodes')
check(guestbook.includes('whitespace-pre-wrap'), 'Guestbook.tsx should preserve text with whitespace-pre-wrap')

if (failures.length) {
  console.error('Smoke test failed:')
  for (const f of failures) console.error(' - ' + f)
  process.exit(1)
}
console.log(`Smoke test passed: ${requiredFiles.length} build artifacts, ${shellFiles.length} HTML shells and security headers verified`)
