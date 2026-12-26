#!/usr/bin/env node
// 二次测试：全量路由回归、生成内容链接安全、静态 SEO 壳与留言板边界检查。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')
const failures = []
const check = (cond, msg) => { if (!cond) failures.push(msg) }

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}
const htmlFiles = walk(dist)
check(htmlFiles.length >= 30, `expected >= 30 prerendered HTML shells, found ${htmlFiles.length}`)
let canonicalChecked = 0
for (const file of htmlFiles) {
  const rel = relative(dist, file).replaceAll('\\', '/')
  const html = readFileSync(file, 'utf8')
  const isNoindex = rel === '404.html' || rel.startsWith('admin/')
  if (isNoindex) {
    check(/name="robots"[^>]*noindex/i.test(html), `${rel}: expected noindex`)
    check(!/rel="canonical"/.test(html), `${rel}: must not expose canonical`)
    continue
  }
  const canonical = html.match(/rel="canonical"\s+href="([^"]+)"/)
  check(Boolean(canonical), `${rel}: canonical missing`)
  if (canonical) {
    const urlPath = new URL(canonical[1]).pathname
    const expected = urlPath === '/' ? 'index.html' : `${urlPath.replace(/^\/|\/$/g, '')}/index.html`
    check(expected === rel || rel === '404.html', `${rel}: canonical path mismatch (${urlPath})`)
    canonicalChecked++
  }
  check(!/<meta\s+name="description"\s+content=""/i.test(html), `${rel}: empty description`)
  check(!/<title>\s*<\/title>/i.test(html), `${rel}: empty title`)
}

// 站点地图中的每个 URL 必须有静态 HTML 壳（Cloudflare Pages 直接命中）
const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8')
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
check(sitemapUrls.length >= 30, 'sitemap should list public routes')
for (const pathname of sitemapUrls) {
  const target = pathname === '/' ? join(dist, 'index.html') : join(dist, pathname.replace(/^\/|\/$/g, ''), 'index.html')
  check(existsSync(target), `sitemap route missing prerendered HTML: ${pathname}`)
}

// 生成内容里的站内链接、外链属性与危险协议
const content = JSON.parse(readFileSync(join(root, 'src/content.generated.json'), 'utf8'))
const objects = []
;(function collect(v) {
  if (typeof v === 'string') objects.push(v)
  else if (Array.isArray(v)) v.forEach(collect)
  else if (v && typeof v === 'object') Object.values(v).forEach(collect)
})(content)
const htmlBlobs = objects.filter((s) => /<\/?[a-z][\s\S]*>/i.test(s) && /href=|src=/.test(s))
let internalLinks = 0
let externalLinks = 0
for (const blob of htmlBlobs) {
  for (const m of blob.matchAll(/href="([^"]+)"/g)) {
    const href = m[1]
    if (/^(?:javascript|vbscript|data):/i.test(href)) {
      failures.push(`dangerous href in generated content: ${href.slice(0, 60)}`)
      continue
    }
    if (href.startsWith('#')) continue
    if (href.startsWith('/') && !href.startsWith('//')) {
      internalLinks++
      const clean = href.split('#')[0].split('?')[0]
      if (!clean) continue
      const candidates = [
        join(dist, clean),
        join(dist, `${clean.replace(/^\//, '').replace(/\/$/, '')}/index.html`),
        join(root, 'public', clean),
      ]
      check(candidates.some((p) => existsSync(p)), `broken internal link in generated content: ${href}`)
    } else if (/^https?:\/\//i.test(href)) {
      externalLinks++
      const anchor = blob.match(new RegExp(`<a[^>]+href="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`))?.[0] || ''
      check(!/target="_blank"/.test(anchor) || /rel="[^"]*(?:noopener|noreferrer)/.test(anchor), `external link missing rel noopener: ${href}`)
    }
  }
}

// 留言板安全边界源码回归
const server = readFileSync(join(root, 'server/guestbook/src/server.mjs'), 'utf8')
check(!/Access-Control-Allow-Origin['"]?\s*:\s*['"]\*/.test(server), 'guestbook server must not allow wildcard CORS')
check(server.includes("split(',').map((part) => normalizeIp(part))"), 'guestbook server must use right-most trusted XFF hop')
const oidc = readFileSync(join(root, 'server/guestbook/src/oidc.mjs'), 'utf8')
check(oidc.includes("header.alg !== 'RS256'"), 'OIDC verifier must pin RS256')
check(oidc.includes('payload.iss !== issuer'), 'OIDC verifier must check issuer')
check(/path: '\/admin\/guestbook'[\s\S]{0,160}noindex: true/.test(readFileSync(join(root, 'scripts/prerender-meta.mjs'), 'utf8')), 'admin route must remain prerendered noindex')

if (failures.length) {
  console.error('Regression test failed:')
  for (const f of failures) console.error(' - ' + f)
  process.exit(1)
}
console.log(`Regression test passed: ${htmlFiles.length} HTML shells (${canonicalChecked} canonical), ${sitemapUrls.length} sitemap routes, ${internalLinks} internal links, ${externalLinks} external links`)
