#!/usr/bin/env node
// AOI 静态审计：检查 XSS 危险汇聚点、硬编码凭据、外链属性、安全响应头与内容协议。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const exts = /\.(ts|tsx|mjs|js|css|html|json|xml|webmanifest)$/
const scanRoots = ['src', 'server/guestbook/src', 'scripts', 'public', 'index.html', 'package.json']
const files = []
for (const entry of scanRoots) {
  const full = join(root, entry)
  if (!existsSync(full)) continue
  if (statSync(full).isFile()) files.push(full)
  else walk(full)
}
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full)
    else if (exts.test(name)) files.push(full)
  }
}

const findings = []
const add = (file, msg) => findings.push(`${relative(root, file)}: ${msg}`)
const secretPatterns = [
  [/AKIA[0-9A-Z]{16}/, 'hardcoded AWS access key'],
  [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'hardcoded private key'],
  [/(?<![?&])(?:password|passwd|secret|api[_-]?key|token)\s*[:=]\s*"[^"\n]{12,}"/i, 'possible hardcoded credential'],
]

for (const file of files) {
  const rel = relative(root, file).replaceAll('\\', '/')
  const text = readFileSync(file, 'utf8')
  for (const [re, label] of secretPatterns) {
    if (re.test(text)) add(file, label)
  }
  if (/^(src|server\/guestbook\/src)\//.test(rel)) {
    if (/\beval\s*\(/.test(text)) add(file, 'eval() is forbidden')
    if (/\bnew\s+Function\s*\(/.test(text)) add(file, 'new Function() is forbidden')
    if (/document\.write\s*\(/.test(text)) add(file, 'document.write() is forbidden')
    if (/dangerouslySetInnerHTML/.test(text) && rel !== 'src/components/Bits.tsx') {
      add(file, 'dangerouslySetInnerHTML only allowed in sanitized Prose component')
    }
    if (/v-html/.test(text)) add(file, 'v-html is forbidden in this React repository')
    if (/Access-Control-Allow-Origin['"]\s*[:=]\s*['"]\*/.test(text)) add(file, 'wildcard CORS is forbidden')
    if (/target=["']_blank["']/.test(text)) {
      const idx = text.indexOf('target="_blank"') >= 0 ? text.indexOf('target="_blank"') : text.indexOf("target='_blank'")
      const window = text.slice(Math.max(0, idx - 400), idx + 400)
      if (!/rel=["'][^"']*(?:noopener|noreferrer)/.test(window)) {
        add(file, 'target="_blank" link missing rel=noopener/noreferrer')
      }
    }
  }
}

for (const forbidden of ['javascript:', 'vbscript:', 'data:text/html']) {
  const content = join(root, 'src/content.generated.json')
  if (readFileSync(content, 'utf8').toLowerCase().includes(forbidden)) {
    add(content, `generated content contains dangerous scheme: ${forbidden}`)
  }
}

const headers = readFileSync(join(root, 'public/_headers'), 'utf8')
for (const required of ['Content-Security-Policy', "script-src 'self'", "object-src 'none'", 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security']) {
  if (!headers.includes(required)) add('public/_headers', `missing security header: ${required}`)
}
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8')
if (/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(indexHtml)) {
  add('index.html', 'inline script blocks CSP script-src self; move to external file')
}
if (!existsSync(join(root, 'public/theme-init.js'))) add('public/theme-init.js', 'missing theme bootstrap script')

if (findings.length) {
  console.error('Static source audit failed:')
  for (const f of findings) console.error(' - ' + f)
  process.exit(1)
}
console.log(`Static source audit passed: ${files.length} files checked, 0 findings`)
