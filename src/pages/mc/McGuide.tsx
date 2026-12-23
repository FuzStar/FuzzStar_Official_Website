import { ArrowRight, Search, X } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { CopyButton, Prose } from '@/components/Bits'
import { Reveal } from '@/components/Reveal'
import { minecraftGuide } from '@/content'
import { useScrollSpy } from '@/hooks/useScrollSpy'
import { cn } from '@/lib/utils'

type CmdSeg = { text: string; kind: 'cmd' | 'sel' | 'cond' | 'plain' }
function cmdSegs(cmd: string): CmdSeg[] {
  const segs: CmdSeg[] = []
  const re = /(\/[a-z][\w:-]*)|(@[asepr]\b)|(\[[^\]]*\])|(\s+)|([^\s/@\[]+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(cmd)) !== null) {
    segs.push({ text: m[0], kind: m[1] ? 'cmd' : m[2] ? 'sel' : m[3] ? 'cond' : 'plain' })
  }
  return segs
}
const segClass = (kind: CmdSeg['kind']) =>
  kind === 'cmd'
    ? 'font-medium text-amber-300'
    : kind === 'sel'
      ? 'text-salt-50'
      : kind === 'cond'
        ? 'text-wharf-400'
        : 'text-salt-100'

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

type Entry = { cmd: string; desc: string }
type Group = { title: string; entries: Entry[] }

function CommandCard({ entry }: { entry: Entry }) {
  return (
    <div className="ticket p-3.5 transition-colors hover:border-wharf-500">
      {entry.cmd && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <code className="break-all font-mono text-sm leading-relaxed">
            {cmdSegs(entry.cmd).map((seg, k) => (
              <span key={k} className={segClass(seg.kind)}>{seg.text}</span>
            ))}
          </code>
          <CopyButton value={entry.cmd} label="复制" />
        </div>
      )}
      <Prose html={entry.desc} className="mt-2.5 text-sm" />
    </div>
  )
}

export function McGuide() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const query = q.trim().toLowerCase()
  const tokens = useMemo(() => query.split(/\s+/).filter(Boolean), [query])

  const sections = minecraftGuide.sections as (typeof minecraftGuide.sections)[number][]

  const matched = useMemo(() => {
    if (!tokens.length) return []
    const out: { entry: Entry; crumb: string }[] = []
    for (const section of sections) {
      for (const group of section.groups as Group[]) {
        for (const entry of group.entries) {
          const cmdLower = entry.cmd.toLowerCase()
          const bare = cmdLower.replace(/^\//, '')
          const hay = `${cmdLower} ${bare} ${stripHtml(entry.desc).toLowerCase()} ${section.title.toLowerCase()} ${group.title.toLowerCase()}`
          if (tokens.every((t) => hay.includes(t))) {
            out.push({ entry, crumb: group.title ? `${section.title} · ${group.title}` : section.title })
          }
        }
      }
    }
    return out
  }, [tokens, sections])

  const visibleSections = useMemo(() => {
    if (!tokens.length) return sections.map((s) => s.id)
    const ids = new Set<string>()
    for (const { crumb } of matched) {
      for (const s of sections) if (crumb.startsWith(s.title)) ids.add(s.id)
    }
    return sections.map((s) => s.id).filter((id) => ids.has(id))
  }, [tokens, sections, matched])

  const { activeId, select } = useScrollSpy(visibleSections, query)

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + (s.groups as Group[]).reduce((n, g) => n + g.entries.length, 0), 0),
    [sections],
  )

  const jumpTo = (id: string) => {
    select(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const navEntries = sections.map((s) => ({
    id: s.id,
    title: s.title,
    count: tokens.length
      ? matched.filter((m) => m.crumb.startsWith(s.title)).length
      : (s.groups as Group[]).reduce((n, g) => n + g.entries.length, 0),
  }))

  return (
    <>
      <BerthHero code="04" label="方块世界 · 指令" title="指令教程" subtitle={minecraftGuide.lead} />
      <div className="wharf-wide py-10 sm:py-12">
        <div className="grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <div className="sign-kicker mb-3">指令分类</div>
              <nav aria-label="指令分类" className="space-y-0.5 border-l border-wharf-600 pl-4">
                {navEntries.map((item, i) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      jumpTo(item.id)
                    }}
                    className={cn(
                      'flex items-center justify-between gap-2 py-1.5 text-sm transition-colors hover:text-amber-300',
                      activeId === item.id ? 'font-medium text-amber-300' : 'text-salt-300',
                    )}
                  >
                    <span>
                      <span className="mr-2 font-num text-xs text-amber-500/80 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                      {item.title}
                    </span>
                    <span className="font-num text-xs text-salt-500 tabular-nums">{item.count}</span>
                  </a>
                ))}
              </nav>
              <div className="mt-8 border-t border-wharf-600 pt-5 text-xs leading-relaxed text-salt-500">
                <p>共收录 {totalCount} 条常用指令，点右上角「复制」直接粘贴进游戏聊天框。</p>
                <Link to="/minecraft/changelog" className="mt-4 inline-flex items-center gap-1 text-amber-300 hover:text-amber-400">
                  查看版本更新日志 <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </aside>

          <div className="min-w-0 max-w-3xl">
            <div className="sticky top-16 z-20 -mx-1 bg-wharf-900/95 px-1 py-3 backdrop-blur">
              <div className="flex items-center gap-3 border border-wharf-500 bg-wharf-950 px-4 py-2.5 focus-within:border-amber-500">
                <Search className="size-4 shrink-0 text-amber-400" />
                <input
                  value={q}
                  onChange={(e) => {
                    const next = new URLSearchParams(searchParams)
                    if (e.target.value.trim()) next.set('q', e.target.value)
                    else next.delete('q')
                    setSearchParams(next, { replace: true })
                  }}
                  placeholder="搜指令或用途：tpa、回家、领地、商店…"
                  aria-label="搜索指令"
                  className="min-w-0 flex-1 bg-transparent text-sm text-salt-50 placeholder:text-salt-500 focus:outline-none"
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams)
                      next.delete('q')
                      setSearchParams(next, { replace: true })
                    }}
                    aria-label="清空搜索"
                    className="text-salt-400 transition-colors hover:text-amber-300"
                  >
                    <X className="size-4" />
                  </button>
                )}
                <span className="shrink-0 border-l border-wharf-600 pl-3 font-num text-xs text-salt-500 tabular-nums">
                  {query ? `${matched.length} 条` : `${totalCount} 条`}
                </span>
              </div>

              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
                {navEntries.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpTo(item.id)}
                    className={cn(
                      'shrink-0 border px-2.5 py-1 text-xs transition-colors',
                      activeId === item.id
                        ? 'border-amber-500 text-amber-300'
                        : 'border-wharf-600 text-salt-400 hover:text-amber-300',
                    )}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </div>

            {query ? (
              matched.length > 0 ? (
                <div className="mt-6 space-y-3">
                  {matched.map(({ entry, crumb }, i) => (
                    <div key={`${entry.cmd}-${i}`}>
                      <div className="sign-kicker mb-2 text-[11px]">{crumb}</div>
                      <CommandCard entry={entry} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-10 border border-dashed border-wharf-600 px-6 py-14 text-center">
                  <p className="text-sm text-salt-300">没有找到和「{q}」对得上的指令</p>
                  <p className="mt-2 text-xs text-salt-500">试试更短的关键词，比如只搜「传送」「领地」或英文命令本身。</p>
                </div>
              )
            ) : (
              <div className="mt-6 space-y-12">
                {sections.map((section, i) => (
                  <section key={section.id} id={section.id} className="scroll-mt-40">
                    <Reveal>
                      <div className="flex items-baseline gap-4 border-b border-wharf-600 pb-3">
                        <span className="font-num text-sm text-amber-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                        <h2 className="sign-title text-2xl">{section.title}</h2>
                      </div>
                    </Reveal>
                    {section.lead && <p className="mt-3 text-sm text-salt-300">{section.lead}</p>}
                    <div className="mt-6 space-y-6">
                      {(section.groups as Group[]).map((group) => (
                        <div key={group.title}>
                          {group.title && <h3 className="sign-kicker mb-3">{group.title}</h3>}
                          <div className="space-y-2.5">
                            {group.entries.map((entry, j) => (
                              <CommandCard key={`${entry.cmd}-${j}`} entry={entry} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    {section.note && (
                      <Prose html={section.note} className="mt-5 border-l-2 border-amber-500 pl-4 text-sm" />
                    )}
                  </section>
                ))}

                <Link
                  to="/minecraft/changelog"
                  className="ticket ticket-stub group flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:border-amber-500/50"
                >
                  <div>
                    <div className="sign-kicker">CHANGELOG</div>
                    <div className="sign-title mt-1 text-lg group-hover:text-amber-300">查看方块世界更新日志</div>
                  </div>
                  <ArrowRight className="size-4 text-salt-500 transition-transform group-hover:translate-x-1 group-hover:text-amber-300" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
