import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import matter from 'gray-matter'
import { load as parseYaml } from 'js-yaml'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ html: false, linkify: true })

// 只放行 http(s)、mailto、站内绝对路径与锚点，阻断 javascript:/data: 等危险协议
md.validateLink = (url) => {
  const value = String(url || '').trim()
  if (!value) return false
  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//'))) return true
  try {
    const parsed = new URL(value)
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol)
  } catch {
    return !/^[a-z][a-z0-9+.-]*:/i.test(value)
  }
}

md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
  `<div class="table-wrap">${self.renderToken(tokens, idx, options)}`
md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
  `${self.renderToken(tokens, idx, options)}</div>`

const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet('href') || ''
  if (/^https?:\/\//i.test(href)) {
    tokens[idx].attrSet('target', '_blank')
    tokens[idx].attrSet('rel', 'noopener noreferrer')
  }
  return defaultLinkOpen(tokens, idx, options, env, self)
}

const slugifyHeading = (text) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '')

function renderWithToc(content) {
  const tokens = md.parse(content, {})
  const toc = []
  const used = new Set()
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.type !== 'heading_open') continue
    const inline = tokens[i + 1]
    if (!inline || inline.type !== 'inline') continue
    const text = inline.content.replace(/\s+/g, ' ').trim()
    const base = slugifyHeading(text) || `heading-${i}`
    let id = base
    let n = 2
    while (used.has(id)) id = `${base}-${n++}`
    used.add(id)
    token.attrSet('id', id)
    if (token.tag === 'h2' || token.tag === 'h3') {
      toc.push({ id, text, level: Number(token.tag.slice(1)) })
    }
  }
  return { html: md.renderer.render(tokens, md.options, {}).trim(), toc }
}
const root = resolve(import.meta.dirname, '..')
const locale = process.env.CONTENT_LOCALE || 'zh'
const contentDir = resolve(root, 'content', locale)
const noticeDir = join(contentDir, 'notice')
const outFile = resolve(root, 'src', 'content.generated.json')

const asText = (value) => (typeof value === 'string' ? value.trim() : '')
const toDateString = (value) => {
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return typeof value === 'string' ? value : ''
}
const renderRich = (value) =>
  typeof value === 'string' && value.trim() ? md.render(value).trim() : ''
const renderInline = (value) =>
  typeof value === 'string' && value.trim() ? md.renderInline(value).trim() : ''

function readYaml(file) {
  const path = join(contentDir, file)
  if (!existsSync(path)) return null
  const raw = readFileSync(path, 'utf8')
  const hasContent = raw
    .split('\n')
    .some((line) => line.trim() !== '' && !line.trimStart().startsWith('#'))
  if (!hasContent) return null
  return parseYaml(raw) ?? null
}

const prepareSite = (raw = {}) => {
  const roles = Array.isArray(raw.roles) ? raw.roles : []
  const prepareRoleGroups = (value) =>
    (Array.isArray(value) ? value : []).map((group) => ({
      title: asText(group.title),
      slots: asText(group.slots),
      note: asText(group.note),
      duty: renderRich(group.duty),
      requirement: renderRich(group.requirement),
    }))

  return {
    ...raw,
    recruitNote: renderRich(raw.recruitNote),
    recruitForm: {
      title: asText(raw.recruitForm?.title),
      url: asText(raw.recruitForm?.url),
    },
    recruitSteps: (Array.isArray(raw.recruitSteps) ? raw.recruitSteps : []).map((step) => ({
      title: asText(step.title),
      desc: asText(step.desc),
    })),
    collaboration: renderRich(raw.collaboration),
    roles: roles.map((role) => ({
      title: asText(role.title),
      slots: asText(role.slots),
      note: asText(role.note),
      duty: renderRich(role.duty),
      requirement: renderRich(role.requirement),
      groups: prepareRoleGroups(role.groups),
    })),
  }
}

const prepareAbout = (raw) => ({
  lead: asText(raw?.lead),
  sections: (Array.isArray(raw?.sections) ? raw.sections : []).map((section) => ({
    title: asText(section.title),
    body: renderRich(section.body),
  })),
})

const prepareEggs = (raw) => {
  const typing = raw?.typing ?? {}
  return {
    konami: asText(raw?.konami?.text),
    typing: { keys: asText(typing.keys), text: asText(typing.text) },
    paw: asText(raw?.paw?.text),
    night: asText(raw?.night?.text),
    year: asText(raw?.year?.text),
    lost: asText(raw?.lost?.text),
    console: asText(raw?.console),
    comment: asText(raw?.comment),
    captain: asText(raw?.captain?.text),
    burst: asText(raw?.burst?.text),
    light: asText(raw?.light?.text),
    lighthouse: asText(raw?.lighthouse?.text),
  }
}

const prepareMinecraft = (raw) => {
  const status = raw?.status ?? {}
  const addresses = Array.isArray(raw?.addresses) ? raw.addresses : []
  const access = Array.isArray(raw?.access) ? raw.access : []
  const faq = Array.isArray(raw?.faq) ? raw.faq : []

  return {
    name: asText(raw?.name),
    lead: asText(raw?.lead),
    status: { java: asText(status.java) },
    addresses: addresses.map((item) => ({
      platform: asText(item.platform),
      label: asText(item.label),
      host: asText(item.host),
      port: item.port === undefined || item.port === null ? '' : String(item.port),
      note: asText(item.note),
    })),
    access: access.map((item) => ({
      title: asText(item.title),
      body: renderRich(item.body),
    })),
    about: renderRich(raw?.about),
    faq: faq.map((item) => ({
      q: asText(item.q),
      a: renderRich(item.a),
    })),
    rules: renderRich(raw?.rules),
    penalty: renderRich(raw?.penalty),
    joinNote: asText(raw?.joinNote),
  }
}

const prepareGuide = (raw) => {
  const sections = Array.isArray(raw?.sections) ? raw.sections : []
  return {
    lead: asText(raw?.lead),
    sections: sections.map((section) => ({
      id: asText(section.id),
      title: asText(section.title),
      lead: asText(section.lead),
      groups: (Array.isArray(section.groups) ? section.groups : []).map((group) => ({
        title: asText(group.title),
        entries: (Array.isArray(group.entries) ? group.entries : []).map((entry) => ({
          cmd: asText(entry.cmd),
          desc: renderInline(entry.desc),
        })),
      })),
      note: renderRich(section.note),
    })),
  }
}

const prepareChangelog = (raw) => {
  const entries = Array.isArray(raw?.entries) ? raw.entries : []
  return {
    lead: asText(raw?.lead),
    entries: entries
      .map((entry) => ({
        date: toDateString(entry.date),
        version: asText(entry.version),
        title: asText(entry.title),
        body: renderRich(entry.body),
        migrate: renderInline(entry.migrate),
      }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  }
}

const readNotices = () => {
  if (!existsSync(noticeDir)) return []
  return readdirSync(noticeDir)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const { data, content } = matter(readFileSync(join(noticeDir, file), 'utf8'))
      const type = data.type === 'article' ? 'article' : 'notice'
      return {
        slug: file.replace(/\.md$/, ''),
        title: asText(data.title),
        date: toDateString(data.date),
        type,
        pinned: Boolean(data.pinned),
        summary: asText(data.summary),
        html: md.render(content).trim(),
      }
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return b.date.localeCompare(a.date)
    })
}

const withAvatar = (rawMembers) => {
  const usedSlugs = new Set()
  return rawMembers.map((member, index) => {
    const base = asText(member.slug) || `member-${index + 1}`
    let slug = base
    let n = 2
    while (usedSlugs.has(slug)) slug = `${base}-${n++}`
    usedSlugs.add(slug)
    const links = Array.isArray(member.links) ? member.links : []
    const tags = Array.isArray(member.tags) ? member.tags.map(asText).filter(Boolean) : []
    const projects = Array.isArray(member.projects) ? member.projects : []
    return {
      ...member,
      slug,
      avatar: asText(member.avatar) || (member.qq ? `https://q1.qlogo.cn/g?b=qq&nk=${member.qq}&s=140` : ''),
      role: asText(member.role),
      bio: asText(member.bio),
      motto: asText(member.motto),
      joined: asText(member.joined),
      tags,
      detail: renderRich(member.detail),
      projects: projects.map((p) => ({
        name: asText(p.name),
        role: asText(p.role),
        desc: asText(p.desc),
        url: asText(p.url),
      })),
      links: links.map((l) => ({
        label: asText(l.label),
        url: asText(l.url),
        value: asText(l.value),
        icon: asText(l.icon),
      })),
    }
  })
}

const mcDir = resolve(root, 'content', 'mc')
const readMcJson = (file, fallback) => {
  const path = join(mcDir, file)
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
}
const readMcMarkdown = (dir) => {
  const full = join(mcDir, dir)
  if (!existsSync(full)) return []
  return readdirSync(full)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const { data: fm, content } = matter(readFileSync(join(full, file), 'utf8'))
      if (fm.layout === 'faq') {
        const chunks = content.split(/^##\s+/m)
        const introHtml = md.render(chunks[0] || '').trim()
        const usedIds = new Set()
        const faqItems = chunks.slice(1).map((chunk, index) => {
          const nl = chunk.indexOf('\n')
          const q = (nl === -1 ? chunk : chunk.slice(0, nl)).trim()
          const body = nl === -1 ? '' : chunk.slice(nl + 1)
          const base = slugifyHeading(q) || `faq-${index + 1}`
          let id = base
          let n = 2
          while (usedIds.has(id)) id = `${base}-${n++}`
          usedIds.add(id)
          return { id, q, html: md.render(body).trim() }
        })
        return { slug: file.replace(/\.md$/, ''), ...fm, html: introHtml, toc: [], faqItems }
      }
      const { html, toc } = renderWithToc(content)
      return { slug: file.replace(/\.md$/, ''), ...fm, html, toc }
    })
}
const mcDocs = readMcMarkdown('docs').sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
const mcNews = readMcMarkdown('news').sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
const mc = {
  config: readMcJson('config.json', {}),
  servers: readMcJson('servers.json', []),
  rules: readMcJson('rules.json', { sections: [], ladder: [], notice: '' }),
  docs: mcDocs,
  news: mcNews,
}

const site = prepareSite(readYaml('site.yaml') ?? {})
const about = prepareAbout(readYaml('about.yaml'))
const members = withAvatar(readYaml('members.yaml') ?? [])
const friends = readYaml('friends.yaml') ?? []
const notices = readNotices()
const eggs = prepareEggs(readYaml('eggs.yaml'))
const minecraft = prepareMinecraft(readYaml('minecraft.yaml'))
const minecraftGuide = prepareGuide(readYaml('minecraft-guide.yaml'))
const changelog = prepareChangelog(readYaml('changelog.yaml'))
const timeline = readYaml('timeline.yaml') ?? { milestones: [] }
const gallery = readYaml('gallery.yaml') ?? { lead: '', works: [], resources: [] }
const terms = prepareAbout(readYaml('terms.yaml'))
const charterPath = join(contentDir, 'charter.md')
const charterRaw = existsSync(charterPath) ? matter(readFileSync(charterPath, 'utf8')) : null
const charterRendered = charterRaw ? renderWithToc(charterRaw.content) : { html: '', toc: [] }
const charter = {
  title: asText(charterRaw?.data.title) || '星绒社区（FuzzStar）组织章程',
  version: asText(charterRaw?.data.version),
  status: asText(charterRaw?.data.status),
  updated: toDateString(charterRaw?.data.updated),
  html: charterRendered.html,
  toc: charterRendered.toc.filter((item) => item.level === 2),
}
const communityRulesPath = join(contentDir, 'community-rules.md')
const communityRulesRaw = existsSync(communityRulesPath) ? matter(readFileSync(communityRulesPath, 'utf8')) : null
const communityRulesRendered = communityRulesRaw ? renderWithToc(communityRulesRaw.content) : { html: '', toc: [] }
const communityRules = {
  title: asText(communityRulesRaw?.data.title) || 'FuzzStar（星绒社区）社群管理规定',
  version: asText(communityRulesRaw?.data.version),
  author: asText(communityRulesRaw?.data.author),
  html: communityRulesRendered.html,
  toc: communityRulesRendered.toc.filter((item) => item.level === 2),
}

const data = { site, about, terms, charter, communityRules, members, friends, notices, eggs, minecraft, minecraftGuide, changelog, timeline, gallery, mc }
mkdirSync(resolve(root, 'src'), { recursive: true })
writeFileSync(outFile, JSON.stringify(data, null, 2) + '\n', 'utf8')

const siteUrl = (site.url || 'https://fuzstar.org').replace(/\/$/, '')
const routes = [
  '/', '/about', '/members', '/news', '/minecraft', '/friends', '/join', '/charter', '/community-rules', '/terms', '/guestbook', '/help', '/status', '/gallery', '/new-year', '/spring-festival', '/changjinhu',
  ...notices.map((n) => `/news/${n.slug}`),
  ...members.map((m) => `/members/${m.slug}`),
  '/minecraft/docs', '/minecraft/news', '/minecraft/guide', '/minecraft/changelog', '/minecraft/rules', '/minecraft/join', '/minecraft/bans',
  ...mcDocs.map((d) => `/minecraft/docs/${d.slug}`),
  ...mcNews.map((n) => `/minecraft/news/${n.slug}`),
]
const xmlEscape = (value = '') =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...routes.map((route) => `  <url><loc>${xmlEscape(`${siteUrl}${route}`)}</loc></url>`),
  '</urlset>',
  '',
].join('\n')
writeFileSync(resolve(root, 'public', 'sitemap.xml'), sitemap, 'utf8')
writeFileSync(resolve(root, 'public', 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8')
const rssPlainText = (html = '') =>
  String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const rssCdata = (text = '') => `<![CDATA[${String(text).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`

function buildRss({ title, pageUrl, description, selfPath, entries }) {
  const buildDate = new Date().toUTCString()
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${xmlEscape(title)}</title>`,
    `    <link>${xmlEscape(pageUrl)}</link>`,
    `    <description>${xmlEscape(description)}</description>`,
    '    <language>zh-CN</language>',
    `    <lastBuildDate>${buildDate}</lastBuildDate>`,
    `    <atom:link href="${xmlEscape(`${siteUrl}${selfPath}`)}" rel="self" type="application/rss+xml" />`,
    ...entries.map((item) => {
      const url = `${siteUrl}${item.path}`
      const date = new Date(item.date)
      const pubDate = Number.isNaN(date.getTime()) ? buildDate : date.toUTCString()
      const body = item.summary || rssPlainText(item.html).slice(0, 280)
      return [
        '    <item>',
        `      <title>${xmlEscape(item.title)}</title>`,
        `      <link>${xmlEscape(url)}</link>`,
        `      <guid isPermaLink="true">${xmlEscape(url)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${rssCdata(body)}</description>`,
        '    </item>',
      ].join('\n')
    }),
    '  </channel>',
    '</rss>',
    '',
  ]
  return lines.join('\n')
}

writeFileSync(
  resolve(root, 'public', 'feed.xml'),
  buildRss({
    title: `${site.org?.nameZh || '星绒社区'} · 新闻与公告`,
    pageUrl: `${siteUrl}/news`,
    description: site.org?.intro || '星绒社区新闻、公告与活动记录。',
    selfPath: '/feed.xml',
    entries: notices.map((n) => ({
      title: n.title,
      path: `/news/${n.slug}`,
      date: n.date,
      summary: n.summary || rssPlainText(n.html),
    })),
  }),
  'utf8',
)
writeFileSync(
  resolve(root, 'public', 'mc-feed.xml'),
  buildRss({
    title: `${mc.config?.name || '方块世界'} · 星港动态`,
    pageUrl: `${siteUrl}/minecraft/news`,
    description: '方块世界服务器更新、维护与活动动态。',
    selfPath: '/mc-feed.xml',
    entries: mcNews.map((n) => ({
      title: n.title,
      path: `/minecraft/news/${n.slug}`,
      date: n.date,
      summary: n.description || rssPlainText(n.html),
    })),
  }),
  'utf8',
)

const indexPath = resolve(root, 'index.html')
if (existsSync(indexPath)) {
  const html = readFileSync(indexPath, 'utf8')
  const comment = eggs.comment ? `<!-- ${eggs.comment.replace(/--/g, '- -')} -->` : ''
  writeFileSync(
    indexPath,
    html.replace(/<!--EGGS_COMMENT_START-->[\s\S]*?<!--EGGS_COMMENT_END-->/, `<!--EGGS_COMMENT_START-->${comment}<!--EGGS_COMMENT_END-->`),
    'utf8',
  )
}

console.log(`内容已生成：${Object.keys(data).length} 个数据集，${notices.length} 条公告，${routes.length} 条站点地图`)
