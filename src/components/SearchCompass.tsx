import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Compass, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { communityRules, mc, members, minecraftGuide, notices } from '@/content'
import { cn } from '@/lib/utils'
import { useDialogA11y } from '@/hooks/useDialogA11y'

const RECENT_KEY = 'fz-compass-recent'

function loadRecent(): SearchItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter((x) => x && typeof x.to === 'string' && typeof x.title === 'string').slice(0, 5)
  } catch {
    return []
  }
}

function pushRecent(item: SearchItem) {
  try {
    const next = [item, ...loadRecent().filter((r) => r.id !== item.id)].slice(0, 5)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // 隐私模式不可写时忽略
  }
}

interface SearchItem {
  id: string
  title: string
  subtitle: string
  category: string
  to: string
  keywords: string
}

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()

let cachedIndex: SearchItem[] | null = null

function getSearchIndex(): SearchItem[] {
  if (cachedIndex) return cachedIndex
  const items: SearchItem[] = [
    { id: 'p-home', title: '首页 · 夜港海图', subtitle: '回到星港首页，看实时船况与泊位导览', category: '页面', to: '/', keywords: 'home 首页 海图 船况' },
    { id: 'p-about', title: '关于我们', subtitle: '星绒社区是什么、在做的事与联系方式', category: '页面', to: '/about', keywords: 'about 关于 社区 简介' },
    { id: 'p-members', title: '成员名册', subtitle: '工作人员与船员档案', category: '页面', to: '/members', keywords: 'members 成员 船员 工作人员 团队' },
    { id: 'p-news', title: '新闻与公告', subtitle: '社区动态、活动安排与招募消息', category: '页面', to: '/news', keywords: 'news 新闻 公告 动态' },
    { id: 'p-friends', title: '友链与合作', subtitle: '友好社区、友情链接与商务合作方式', category: '页面', to: '/friends', keywords: 'friends 友链 链接 合作 赞助' },
    { id: 'p-join', title: '加入我们（社群与招新）', subtitle: '加 QQ 群 / QQ 频道 / Discord，或报名工作团队', category: '页面', to: '/join', keywords: 'join 加入 招新 招募 群 qq 频道 discord 问卷' },
    { id: 'm-home', title: '方块世界首页', subtitle: '生存服、生电服、幻形者诅咒、兽化实验室四个世界介绍', category: 'MC', to: '/minecraft', keywords: 'minecraft mc 方块世界 服务器 生电 红石' },
    { id: 'm-docs', title: '文档中心', subtitle: '方块世界全部指南与说明书目录', category: 'MC', to: '/minecraft/docs', keywords: 'docs 文档 教程 指南' },
    { id: 'm-news', title: '星港动态（MC 新闻）', subtitle: '服务器更新日志与活动记录', category: 'MC', to: '/minecraft/news', keywords: 'mc news 动态 更新' },
    { id: 'p-newyear', title: '2027 跨年倒计时', subtitle: '夜港跨年船票，精确到北京时间的实时倒计时', category: '跨年', to: '/new-year', keywords: '跨年 新年 倒计时 2027 元旦 守岁 countdown new year' },
    { id: 'p-spring-festival', title: '2027 春节倒计时', subtitle: '丁未羊年正月初一守岁倒计时（2 月 6 日零点，除夕 2 月 5 日）', category: '跨年', to: '/spring-festival', keywords: '春节 过年 农历新年 除夕 守岁 羊年 丁未 倒计时 spring festival lunar new year chunjie' },
    { id: 'p-guestbook', title: '夜港留言簿', subtitle: '登录社区账号给夜港留一句话，看看船员们的留言', category: '社区', to: '/guestbook', keywords: '留言板 留言簿 留言 讨论 船员 树洞 guestbook message board' },
    { id: 'p-charter', title: '组织章程', subtitle: '组织架构、部门职责与行为边界的草案公示文本', category: '社区', to: '/charter', keywords: '章程 制度 规则 组织 架构 部门 charter' },
    { id: 'p-help', title: '帮助中心', subtitle: '新人上船三步走、常见问题与联系管理组', category: '社区', to: '/help', keywords: '帮助 faq 常见问题 新人 指南 教程 忘记密码 申诉 help' },
    { id: 'p-status', title: '服务状态', subtitle: '官网、留言簿、统一身份与 MC 服务器的实时在线情况', category: '社区', to: '/status', keywords: '状态 status 在线 探测 监控 服务 故障 uptime' },
    { id: 'p-gallery', title: '作品与资源', subtitle: '船员作品展示、壁纸素材与资源下载', category: '社区', to: '/gallery', keywords: '作品墙 画廊 绘画 兽设 截图 壁纸 资源 下载 投稿 gallery' },
    { id: 'p-changjinhu', title: '长津湖战役胜利76周年纪念日', subtitle: '纪念 1950 年 12 月 24 日长津湖战役胜利，致敬最可爱的人', category: '纪念', to: '/changjinhu', keywords: '长津湖 抗美援朝 志愿军 纪念日 冰雕连 杨根思 12月24日 changjin memorial' },
    { id: 'p-charter', title: '组织章程（草案公示）', subtitle: '成员身份、部门职责、议事表决、行为边界与申诉规则', category: '章程', to: '/charter', keywords: '章程 宪章 规则 制度 议事 投票 charter' },
    { id: 'p-terms', title: '社区公约', subtitle: '相处方式、内容边界、隐私与版权约定', category: '公约', to: '/terms', keywords: '公约 条款 社区规范 隐私 版权 terms rules' },
    { id: 'p-community-rules', title: '社群管理规定', subtitle: '入群须知、友善共识、绝对红线、内容分级、版权保护、约稿交易与处罚申诉', category: '规定', to: '/community-rules', keywords: '社群规定 管理规定 群规 红线 入群 申诉 处罚 刷屏 盗设 流设 约稿 规则 rules' },
    { id: 'm-guide', title: '指令教程', subtitle: '常用服务器指令与使用说明', category: 'MC', to: '/minecraft/guide', keywords: 'guide 指令 命令 教程' },
    { id: 'm-changelog', title: '方块世界更新日志', subtitle: '版本迭代记录与升级提示', category: 'MC', to: '/minecraft/changelog', keywords: 'changelog 更新日志 版本 记录 日志 更新' },
    { id: 'm-rules', title: '服务器规则与处罚阶梯', subtitle: '红线行为、违规分级处理与申诉', category: 'MC', to: '/minecraft/rules', keywords: 'rules 规则 处罚 封禁 规矩' },
    { id: 'm-join', title: '如何加入服务器（连接地址与端口）', subtitle: 'Java 版 / 基岩版地址、端口、皮肤站登录说明', category: 'MC', to: '/minecraft/join', keywords: 'join 连接 地址 端口 ip 基岩 java 外置登录 littleskin 离线' },
    { id: 'm-bans', title: '封禁公示查询', subtitle: '在线查询玩家封禁状态与历史记录', category: 'MC', to: '/minecraft/bans', keywords: 'bans 封禁 查询 黑名单' },
  ]

  for (const heading of communityRules.toc || []) {
    items.push({
      id: `rules-${heading.id}`,
      title: heading.text,
      subtitle: '社群管理规定 · 章节',
      category: '规定',
      to: `/community-rules#${heading.id}`,
      keywords: `社群规定 管理规定 群规 ${heading.text}`,
    })
  }

  for (const m of members) {
    items.push({
      id: `crew-${m.slug}`,
      title: `${m.name} · ${m.role}`,
      subtitle: m.motto || m.bio,
      category: '船员',
      to: `/members/${m.slug}`,
      keywords: `${m.tags.join(' ')} ${m.qq || ''}`.trim(),
    })
  }

  for (const doc of mc.docs) {
    const base = `/minecraft/docs/${doc.slug}`
    items.push({
      id: `doc-${doc.slug}`,
      title: doc.title,
      subtitle: doc.description || `${doc.section}文档`,
      category: '文档',
      to: base,
      keywords: `${doc.section} ${stripHtml(doc.html).slice(0, 1500)}`,
    })
    for (const heading of doc.toc || []) {
      items.push({
        id: `toc-${doc.slug}-${heading.id}`,
        title: heading.text,
        subtitle: `${doc.title} · 小节`,
        category: '小节',
        to: `${base}#${heading.id}`,
        keywords: `${doc.title} ${doc.section}`,
      })
    }
    for (const faq of doc.faqItems || []) {
      items.push({
        id: `faq-${doc.slug}-${faq.id}`,
        title: faq.q,
        subtitle: stripHtml(faq.html).slice(0, 90),
        category: '问答',
        to: `/minecraft/docs/${doc.slug}#${faq.id}`,
        keywords: `${doc.title} ${stripHtml(faq.html).slice(0, 300)}`,
      })
    }
  }

  for (const notice of notices) {
    items.push({
      id: `notice-${notice.slug}`,
      title: notice.title,
      subtitle: `${notice.date} · ${notice.summary || stripHtml(notice.html).slice(0, 70)}`,
      category: notice.type === 'notice' ? '公告' : '文章',
      to: `/news/${notice.slug}`,
      keywords: `${notice.date} ${notice.summary} ${stripHtml(notice.html).slice(0, 800)}`,
    })
  }

  for (const item of mc.news) {
    items.push({
      id: `mcnews-${item.slug}`,
      title: item.title,
      subtitle: `${item.date} · ${item.description || ''}`,
      category: item.tag ? `动态 · ${item.tag}` : '动态',
      to: `/minecraft/news/${item.slug}`,
      keywords: `${item.tag} ${item.date} ${stripHtml(item.html).slice(0, 800)}`,
    })
  }

  for (const section of minecraftGuide.sections) {
    for (const group of section.groups) {
      for (const entry of group.entries) {
        items.push({
          id: `cmd-${entry.cmd}`,
          title: entry.cmd,
          subtitle: `${group.title || section.title} · ${stripHtml(entry.desc)}`,
          category: '指令',
          to: `/minecraft/guide?q=${encodeURIComponent(entry.cmd.split(' ')[0])}`,
          keywords: `${section.title} ${group.title} ${stripHtml(entry.desc)}`,
        })
      }
    }
  }

  cachedIndex = items
  return items
}

function searchItems(index: SearchItem[], rawQuery: string): SearchItem[] {
  const query = rawQuery.trim().toLowerCase()
  if (!query) {
    const preferred = ['p-join', 'm-join', 'm-docs', 'm-guide', 'm-bans', 'm-home']
    return preferred.map((id) => index.find((i) => i.id === id)).filter((i): i is SearchItem => Boolean(i))
  }
  const tokens = query.split(/\s+/).filter(Boolean)
  const scored: { item: SearchItem; score: number }[] = []
  for (const item of index) {
    const title = item.title.toLowerCase()
    const haystack = `${title} ${item.subtitle.toLowerCase()} ${item.keywords.toLowerCase()}`
    if (!tokens.every((t) => haystack.includes(t))) continue
    let score = 0
    if (title.includes(query)) score += 60
    if (title.startsWith(query)) score += 25
    for (const token of tokens) {
      if (title.includes(token)) score += 20
    }
    if (item.category === '页面' || item.category === '文档' || item.category === 'MC') score += 8
    scored.push({ item, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length)
    .slice(0, 40)
    .map((s) => s.item)
}

interface SearchCompassProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SearchCompass({ open, onOpenChange }: SearchCompassProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recent, setRecent] = useState<SearchItem[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const reduced = useReducedMotion()

  const index = useMemo(() => getSearchIndex(), [])
  const isEmptyQuery = !query.trim()
  const results = useMemo(() => searchItems(index, query), [index, query])
  const defaultItems = useMemo(() => results.filter((r) => !recent.some((rec) => rec.id === r.id)), [results, recent])
  const flatItems = useMemo(
    () => (isEmptyQuery ? [...recent, ...defaultItems] : results),
    [isEmptyQuery, recent, defaultItems, results],
  )

  useDialogA11y(open, dialogRef, () => onOpenChange(false), { initialFocus: () => inputRef.current })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    setRecent(loadRecent())
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const go = (item?: SearchItem) => {
    if (!item) return
    pushRecent(item)
    onOpenChange(false)
    navigate(item.to)
  }

  const onInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (flatItems.length ? (i + 1) % flatItems.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (flatItems.length ? (i - 1 + flatItems.length) % flatItems.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(flatItems[activeIndex])
    }
  }

  useEffect(() => {
    if (!open) return
    const active = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const renderItem = (item: SearchItem, i: number) => (
    <button
      key={item.id}
      type="button"
      data-index={i}
      role="option"
      aria-selected={i === activeIndex}
      onMouseEnter={() => setActiveIndex(i)}
      onClick={() => go(item)}
      className={cn(
        'flex w-full items-start justify-between gap-4 px-3 py-3 text-left transition-colors',
        i === activeIndex ? 'bg-wharf-800 text-amber-300' : 'text-salt-100',
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-sm font-medium text-salt-50">{item.title}</span>
          <span className="border border-wharf-600 px-1.5 py-0.5 text-[10px] leading-none text-amber-400">
            {item.category}
          </span>
        </div>
        {item.subtitle && <p className="mt-1 line-clamp-1 text-xs text-salt-500">{item.subtitle}</p>}
      </div>
      <ArrowUpRight className={cn('mt-1 size-4 shrink-0', i === activeIndex ? 'text-amber-300' : 'text-salt-500/40')} />
    </button>
  )

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]">
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.15 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          />
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="全站搜索"
            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.99 }}
            transition={{ duration: reduced ? 0 : 0.16, ease: 'easeOut' }}
            className="ticket relative flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden border-amber-500/40 bg-wharf-950 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-wharf-600 bg-wharf-900 px-5 py-4">
              <Search className="size-5 shrink-0 text-amber-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="搜索文档小节、FAQ、指令、公告、成员…"
                className="min-w-0 flex-1 bg-transparent text-base text-salt-50 placeholder:text-salt-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="border border-wharf-600 px-2 py-0.5 font-num text-[11px] text-salt-500 transition-colors hover:border-amber-500 hover:text-amber-300"
              >
                ESC
              </button>
            </div>

            <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-2.5" role="listbox" aria-label="搜索结果">
              {flatItems.length > 0 ? (
                <>
                  {isEmptyQuery && recent.length > 0 && (
                    <>
                      <div className="flex items-center justify-between px-3 pt-1 pb-1 font-num text-[11px] tracking-wider text-salt-500">
                        <span>最近访问</span>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              localStorage.removeItem(RECENT_KEY)
                            } catch {
                              // 忽略不可写异常
                            }
                            setRecent([])
                            setActiveIndex(0)
                          }}
                          className="text-salt-500 transition-colors hover:text-amber-300"
                        >
                          清空记录
                        </button>
                      </div>
                      {recent.map((item, i) => renderItem(item, i))}
                      <div className="px-3 pt-3 pb-1 font-num text-[11px] tracking-wider text-salt-500">常用航线</div>
                    </>
                  )}
                  {!isEmptyQuery && (
                    <div className="px-3 py-2 font-num text-[11px] tracking-wider text-salt-500">
                      匹配 {results.length} 条结果
                    </div>
                  )}
                  {(isEmptyQuery ? defaultItems : results).map((item, i) =>
                    renderItem(item, i + (isEmptyQuery ? recent.length : 0)),
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center py-12 text-center">
                  <Compass className="size-8 text-wharf-500" />
                  <p className="mt-3 text-sm text-salt-300">这片海域没搜到相关记录</p>
                  <p className="mt-1 text-xs text-salt-500">换个关键词试试，比如“领地”“外置登录”“端口”或“招新”。</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-wharf-600 bg-wharf-900 px-5 py-2.5 font-num text-[11px] text-salt-500">
              <div className="flex items-center gap-4">
                <span>↑↓ 选择</span>
                <span>↵ 前往</span>
                <span>ESC 关闭</span>
              </div>
              <span className="text-salt-500/70">HARBOR COMPASS</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
