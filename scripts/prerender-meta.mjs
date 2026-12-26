// 在 vite build 之后执行：为每个已知路由写出带独立 title/description/og/canonical 的静态 HTML 壳。
// 纯 Node 实现，不依赖 Puppeteer；页面内容仍由客户端 React 挂载渲染。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const distDir = join(root, 'dist')
const data = JSON.parse(readFileSync(join(root, 'src', 'content.generated.json'), 'utf8'))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const { site, about, members, notices, mc } = data
const buildVersion = String(pkg.version || '0.0.0')
const buildId = (process.env.GITHUB_SHA || process.env.CF_PAGES_COMMIT_SHA || process.env.CI_COMMIT_SHA || 'local').slice(0, 12)
const requirementId = 'FSW-2026-12-26-01' 

const origin = (site.url || 'https://fuzstar.org').replace(/\/$/, '')
const brandZh = site.org.nameZh || '星绒社区'
const brandEn = site.org.name || 'FuzzStar'
const mcName = mc.config?.name || '暖绒星港'
const defaultDesc = `${brandZh}（${brandEn}）是一个非官方的福瑞同好组织，把散在各处的同好聚到一处。`

const stripHtml = (html = '') =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

const shortText = (text, max = 140) => {
  const clean = (text || '').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

const esc = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

function buildRouteMetas() {
  const list = [
    { path: '/', title: `${brandZh} ${brandEn}`, description: site.org?.intro || defaultDesc, image: '/og-image.png' },
    { path: '/about', title: `关于我们 · ${brandZh}`, description: about.lead || defaultDesc, image: '/og/about.png' },
    { path: '/members', title: `工作人员 · ${brandZh}`, description: '社区靠这些人出力维持。来看看星绒社区的船员名册。', image: '/og/members.png' },
    { path: '/news', title: `新闻与公告 · ${brandZh}`, description: '社区动态、活动安排和招募消息，都记在这里。', image: '/og/news.png' },
    { path: '/friends', title: `友链与合作 · ${brandZh}`, description: site.collaborationLead || '友好社区与合作伙伴。', image: '/og/friends.png' },
    { path: '/join', title: `加入我们 · ${brandZh}`, description: site.joinLead || defaultDesc, image: '/og/join.png' },
    { path: '/charter', title: `组织章程（草案公示）· ${brandZh}`, description: '星绒社区（FuzzStar）组织章程草案公示：成员身份、部门职责、行为边界、申诉与资产原则。', image: '/og/about.png' },
    { path: '/community-rules', title: `社群管理规定 · ${brandZh}`, description: 'FuzzStar（星绒社区）社群管理规定：入群须知、友善共识、绝对红线、内容分级、版权保护、约稿交易与处罚申诉。', image: '/og/about.png' },
    { path: '/help', title: `帮助中心 · ${brandZh}`, description: '新人上船三步走、常见问题解答与联系管理组的方式，从注册账号到进服开黑一次说清。', image: '/og-image.png' },
    { path: '/status', title: `服务状态 · ${brandZh}`, description: '星港各服务实时状态：官网、留言簿、统一身份与 MC 服务器在线情况，每分钟自动检测。', image: '/og-image.png' },
    { path: '/gallery', title: `作品与资源 · ${brandZh}`, description: '船员们的绘画作品、截图与社区资源下载，持续收集中。', image: '/og-image.png' },
    { path: '/terms', title: `社区公约 · ${brandZh}`, description: '几条大家都要守的约定，简短，但认真算数。', image: '/og/terms.png' },
    { path: '/new-year', title: `2027 跨年倒计时 · ${brandZh}`, description: '夜港跨年倒计时：距离 2027 年 1 月 1 日零点（北京时间），一起来守岁。', image: '/og-image.png' },
    { path: '/2027', title: `2027 跨年倒计时 · ${brandZh}`, description: '夜港跨年倒计时：距离 2027 年 1 月 1 日零点（北京时间），一起来守岁。', image: '/og-image.png' },
    { path: '/spring-festival', title: `2027 春节倒计时 · ${brandZh}`, description: '夜港春节守岁倒计时：距离 2027 年 2 月 6 日正月初一零点（北京时间，除夕 2 月 5 日），一起来过年。', image: '/og-image.png' },
    { path: '/chunjie', title: `2027 春节倒计时 · ${brandZh}`, description: '夜港春节守岁倒计时：距离 2027 年 2 月 6 日正月初一零点（北京时间，除夕 2 月 5 日），一起来过年。', image: '/og-image.png' },
    { path: '/changjinhu', title: `长津湖战役胜利76周年纪念日 · ${brandZh}`, description: '铭记历史，缅怀先烈。纪念 1950 年 12 月 24 日长津湖战役胜利，致敬最可爱的人。', image: '/og-image.png' },
    { path: '/guestbook', title: `夜港留言簿 · ${brandZh}`, description: '靠岸的船员留下一句话：星绒社区夜港留言簿，登录统一账号即可留言。', image: '/og-image.png' },
    { path: '/admin/guestbook', title: `留言板管理台 · ${brandZh}`, description: '留言板内部管理页面。', image: '/og-image.png', noindex: true },
    { path: '/minecraft', title: `${mcName} · ${brandZh}`, description: mc.config?.seo?.description || mc.config?.intro || defaultDesc, image: '/og/minecraft.png' },
    { path: '/minecraft/docs', title: `文档中心 · ${mcName}`, description: '从客户端准备到各服玩法机制，方块世界的官方说明书都在这里。', image: '/og/minecraft.png' },
    { path: '/minecraft/news', title: `星港动态 · ${mcName}`, description: `${mcName}的版本更新、维护通知与活动记录。`, image: '/og/minecraft.png' },
    { path: '/minecraft/guide', title: `指令教程 · ${mcName}`, description: '领地、商店、传送、技能等常用指令速查与教程。', image: '/og/minecraft.png' },
    { path: '/minecraft/changelog', title: `更新日志 · ${mcName}`, description: '方块世界版本迭代、玩法更新与升级提示记录。', image: '/og/minecraft.png' },
    { path: '/minecraft/rules', title: `服务器规则 · ${mcName}`, description: '入服前请读一遍：三条红线、分级处罚与举报处理规则。', image: '/og/minecraft.png' },
    { path: '/minecraft/join', title: `加入说明 · ${mcName}`, description: 'Java 版与基岩版连接地址、正版与外置登录方式说明。', image: '/og/minecraft.png' },
    { path: '/minecraft/bans', title: `封禁公示 · ${mcName}`, description: '当前生效与历史封禁记录公开查询。', image: '/og/minecraft.png' },
  ]

  for (const doc of mc.docs || []) {
    list.push({
      path: `/minecraft/docs/${doc.slug}`,
      title: `${doc.title} · ${mcName}`,
      description: shortText(doc.description || mc.config?.intro || defaultDesc),
      image: '/og/minecraft.png',
    })
  }
  for (const item of mc.news || []) {
    list.push({
      path: `/minecraft/news/${item.slug}`,
      title: `${item.title} · 星港动态`,
      description: shortText(item.description || stripHtml(item.html) || defaultDesc),
      image: '/og/minecraft.png',
    })
  }
  for (const notice of notices || []) {
    list.push({
      path: `/news/${notice.slug}`,
      title: `${notice.title} · ${brandZh}`,
      description: shortText(notice.summary || stripHtml(notice.html) || defaultDesc),
      image: '/og/news.png',
    })
  }
  for (const member of members || []) {
    list.push({
      path: `/members/${member.slug}`,
      title: `${member.name} · 船员档案 - ${brandZh}`,
      description: shortText(member.bio || member.motto || defaultDesc),
      image: '/og/members.png',
    })
  }
  return list
}

function upsertTag(html, regex, tagHtml) {
  if (regex.test(html)) return html.replace(regex, tagHtml)
  return html.replace('</head>', `    ${tagHtml}\n  </head>`)
}

function applyMeta(html, meta) {
  const pageUrl = `${origin}${meta.path === '/' ? '/' : meta.path}`
  const imageUrl = meta.image.startsWith('http') ? meta.image : `${origin}${meta.image}`
  const canonicalPath = meta.path === '/' ? '/' : meta.path

  html = html.replace(/<html\b([^>]*)>/, (_m, attrs) => `<html${attrs.replace(/\sdata-build="[^"]*"/g, '')} data-build="${esc(buildId)}">`)
  html = upsertTag(html, /<meta\s+name="build-version"[^>]*>/, `<meta name="build-version" content="${esc(buildVersion)}" />`)
  html = upsertTag(html, /<meta\s+name="build-id"[^>]*>/, `<meta name="build-id" content="${esc(buildId)}" />`)
  html = upsertTag(html, /<meta\s+name="build-requirement"[^>]*>/, `<meta name="build-requirement" content="${esc(requirementId)}" />`)
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`)
  html = upsertTag(html, /<meta\s+name="description"[^>]*>/, `<meta name="description" content="${esc(meta.description)}" />`)
  html = upsertTag(html, /<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(meta.title)}" />`)
  html = upsertTag(html, /<meta\s+property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(meta.description)}" />`)
  html = upsertTag(html, /<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(pageUrl)}" />`)
  html = upsertTag(html, /<meta\s+property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(imageUrl)}" />`)
  html = upsertTag(html, /<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(`${origin}${canonicalPath}`)}" />`)
  html = html.replace(/\s*<meta\s+name="robots"[^>]*>/g, '')
  if (meta.noindex) {
    html = html.replace(/\s*<link\s+rel="canonical"[^>]*>/g, '')
    html = upsertTag(html, /<meta\s+name="robots"[^>]*>/, `<meta name="robots" content="noindex, nofollow" />`)
  }
  return html
}

const shell = readFileSync(join(distDir, 'index.html'), 'utf8')
const routes = buildRouteMetas()

for (const meta of routes) {
  const html = applyMeta(shell, meta)
  if (meta.path === '/') {
    writeFileSync(join(distDir, 'index.html'), html, 'utf8')
  } else {
    const outDir = join(distDir, meta.path.replace(/^\//, ''))
    mkdirSync(outDir, { recursive: true })
    writeFileSync(join(outDir, 'index.html'), html, 'utf8')
  }
}

const notFoundHtml = applyMeta(shell, {
  path: '/404',
  title: `404 · 泊位未登记 - ${brandZh}`,
  description: defaultDesc,
  image: '/og-image.png',
  noindex: true,
})
writeFileSync(join(distDir, '404.html'), notFoundHtml, 'utf8')

console.log(`分享卡片壳已生成：${routes.length} 条路由 HTML + 404.html`)
