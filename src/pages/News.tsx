import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, Rss, Search, X } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { Prose, ShareLinkButton } from '@/components/Bits'
import { notices, type Notice } from '@/content'

function NoticeCard({ notice }: { notice: Notice }) {
  return (
    <article className="ticket p-5">
      <div className="flex items-center justify-between gap-3 font-mono text-xs text-salt-500">
        <span className="tabular-nums">{notice.date.replace(/-/g, '.')}</span>
        <span>{notice.type === 'notice' ? '公告' : '文章'}</span>
      </div>
      <h3 className="sign-title mt-3 text-xl">
        <Link to={`/news/${notice.slug}`} className="transition-colors hover:text-amber-300">
          {notice.title}
        </Link>
      </h3>
      {notice.type === 'article' && notice.summary ? (
        <p className="mt-3 text-sm text-salt-300">{notice.summary}</p>
      ) : (
        <Prose html={notice.html} className="mt-3" />
      )}
      <Link to={`/news/${notice.slug}`} className="mt-4 inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-400">
        查看全文 <ArrowUpRight className="size-3.5" />
      </Link>
    </article>
  )
}

const typeTabs = [
  { key: 'all', label: '全部' },
  { key: 'notice', label: '公告' },
  { key: 'article', label: '文章' },
] as const

export function News() {
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'notice' | 'article'>('all')
  const trimmed = query.trim().toLowerCase()
  const filtering = Boolean(trimmed) || typeFilter !== 'all'

  const filtered = notices.filter((n) => {
    if (typeFilter !== 'all' && n.type !== typeFilter) return false
    if (!trimmed) return true
    const text = n.html.replace(/<[^>]*>/g, ' ').toLowerCase()
    return n.title.toLowerCase().includes(trimmed) || n.summary.toLowerCase().includes(trimmed) || text.includes(trimmed)
  })

  const pinned = filtering ? [] : notices.filter((n) => n.pinned)
  const rest = filtering ? filtered : notices.filter((n) => !n.pinned)
  const byYear = new Map<string, Notice[]>()
  for (const notice of rest) {
    const year = notice.date.slice(0, 4) || '——'
    if (!byYear.has(year)) byYear.set(year, [])
    byYear.get(year)!.push(notice)
  }

  return (
    <div className="wharf-wide">
      <BerthHero code="03" label="新闻" title="新闻与公告" subtitle="社区动态、活动安排和招募消息，都记在这里。" />
      <div className="py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 font-mono text-xs text-salt-500">
            <span>HARBOR LOG</span>
            <span className="h-px w-6 bg-wharf-500" />
            <span>{filtering ? `筛出 ${filtered.length} / ${notices.length} 篇` : `共 ${notices.length} 篇记录`}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/feed.xml"
              target="_blank"
              rel="noopener noreferrer"
              title="用阅读器订阅公告 RSS"
              className="inline-flex items-center gap-1.5 border border-wharf-600 bg-wharf-950 px-2.5 py-1.5 text-xs text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
            >
              <Rss className="size-3.5" /> RSS
            </a>
            <div className="flex border border-wharf-600 bg-wharf-950">
              {typeTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs transition-colors ${
                    typeFilter === tab.key
                      ? 'bg-amber-500 font-semibold text-wharf-950'
                      : 'text-salt-300 hover:text-amber-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 size-3.5 text-salt-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索标题或正文…"
                className="w-56 border border-wharf-600 bg-wharf-950 py-1.5 pl-9 pr-8 text-xs text-salt-100 placeholder:text-salt-500 focus:border-amber-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => setQuery('')}
                  className="absolute right-2 text-salt-500 hover:text-amber-300"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </label>
          </div>
        </div>

        {pinned.length > 0 && (
          <>
            <h2 className="sign-kicker mt-8">置顶</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {pinned.map((notice) => (
                <NoticeCard key={notice.slug} notice={notice} />
              ))}
            </div>
          </>
        )}

        {Array.from(byYear.entries()).map(([year, entries]) => (
          <div key={year}>
            <div className="mt-12 flex items-baseline gap-4">
              <span className="font-mono text-2xl text-amber-400 tabular-nums">{year}</span>
              <span className="sign-kicker">{entries.length} 条</span>
              <span className="h-px flex-1 bg-wharf-600" />
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {entries.map((notice) => (
                <NoticeCard key={notice.slug} notice={notice} />
              ))}
            </div>
          </div>
        ))}

        {filtering && filtered.length === 0 && (
          <div className="ticket mt-10 py-14 text-center">
            <p className="text-sm text-salt-300">没有找到匹配的记录</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setTypeFilter('all')
              }}
              className="mt-3 text-xs text-amber-300 hover:text-amber-400"
            >
              清空筛选条件
            </button>
          </div>
        )}

        {notices.length === 0 && <p className="py-16 text-center text-salt-500">还没有记录。</p>}
      </div>
    </div>
  )
}

export function NewsDetail() {
  const { slug } = useParams()
  const notice = notices.find((n) => n.slug === slug)

  if (!notice) {
    return (
      <div className="wharf-wide py-24 text-center">
        <p className="text-salt-500">这份档案不存在。</p>
        <Link to="/news" className="mt-4 inline-block text-sm text-amber-300">返回记录</Link>
      </div>
    )
  }

  return (
    <div className="wharf-wide max-w-3xl">
      <header className="border-b border-wharf-600 py-14">
        <Link to="/news" className="inline-flex items-center gap-1.5 text-sm text-salt-500 transition-colors hover:text-amber-300">
          <ArrowLeft className="size-4" /> 返回记录
        </Link>
        <div className="sign-kicker mt-8">
          {notice.date.replace(/-/g, '.')} · {notice.type === 'notice' ? '公告' : '文章'}
        </div>
        <h1 className="sign-title mt-4 text-3xl leading-tight sm:text-4xl">{notice.title}</h1>
        <div className="mt-6">
          <ShareLinkButton label="复制本页链接" />
        </div>
      </header>
      <Prose html={notice.html} className="py-12 text-base" />
    </div>
  )
}
