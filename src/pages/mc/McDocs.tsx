import { ArrowLeft, ArrowRight, ChevronRight, List } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'
import { FaqAccordion } from '@/components/FaqAccordion'
import { Reveal } from '@/components/Reveal'
import { mc, type McDoc } from '@/content'

const sectionOrder = ['入门', '玩法指南', '帮助', '其他']

const sectionRank = (section: string) => {
  const i = sectionOrder.indexOf(section)
  return i === -1 ? sectionOrder.length : i
}

const sortedDocs: McDoc[] = [...mc.docs].sort(
  (a, b) => sectionRank(a.section) - sectionRank(b.section) || a.order - b.order,
)

function groupDocs() {
  const groups = new Map<string, McDoc[]>()
  for (const doc of sortedDocs) {
    if (!groups.has(doc.section)) groups.set(doc.section, [])
    groups.get(doc.section)!.push(doc)
  }
  return [...groups.entries()]
}

function DocSidebarNav({ currentSlug }: { currentSlug?: string }) {
  return (
    <nav className="space-y-6" aria-label="文档导航">
      {groupDocs().map(([section, docs]) => (
        <div key={section}>
          <div className="sign-kicker px-3">{section}</div>
          <ul className="mt-2 space-y-0.5">
            {docs.map((doc) => {
              const active = doc.slug === currentSlug
              return (
                <li key={doc.slug}>
                  <Link
                    to={`/minecraft/docs/${doc.slug}`}
                    aria-current={active ? 'page' : undefined}
                    className={`block border-l-2 py-2 pl-3 pr-2 text-sm leading-snug transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500/10 font-medium text-amber-300'
                        : 'border-transparent text-salt-300 hover:border-wharf-400 hover:bg-wharf-800/60 hover:text-salt-50'
                    }`}
                  >
                    {doc.title}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function McDocs() {
  return (
    <>
      <BerthHero code="04" label="方块世界 · 文档" title="文档中心" subtitle="从客户端准备到各服玩法机制，星港的官方说明书都在这里。" />
      <div className="wharf-wide py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <DocSidebarNav />
            </div>
          </aside>

          <div className="space-y-12">
            {groupDocs().map(([section, docs]) => (
              <section key={section}>
                <div className="flex items-baseline justify-between gap-4 border-b border-wharf-600 pb-4">
                  <h2 className="sign-title text-2xl">{section}</h2>
                  <span className="font-num text-xs text-salt-500 tabular-nums">{docs.length} 篇</span>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {docs.map((doc, j) => (
                    <Reveal key={doc.slug} delay={j * 0.04}>
                      <Link
                        to={`/minecraft/docs/${doc.slug}`}
                        className="ticket notice-row group flex h-full flex-col justify-between p-5"
                      >
                        <div>
                          <div className="sign-kicker">{section}</div>
                          <h3 className="sign-title mt-2 text-xl transition-colors group-hover:text-amber-300">
                            {doc.title}
                          </h3>
                          {doc.description && (
                            <p className="mt-2.5 text-sm leading-relaxed text-salt-300">{doc.description}</p>
                          )}
                        </div>
                        <div className="mt-5 flex items-center gap-1 text-xs text-amber-300">
                          阅读文档
                          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                        </div>
                      </Link>
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function TocList({ doc, activeId, onSelect }: { doc: McDoc; activeId?: string; onSelect?: (id: string) => void }) {
  if (!doc.toc || doc.toc.length === 0) return null
  return (
    <nav aria-label="本页目录" className="space-y-0.5">
      {doc.toc.map((item) => {
        const active = item.id === activeId
        return (
          <a
            key={item.id}
            href={`#${encodeURIComponent(item.id)}`}
            aria-current={active ? 'location' : undefined}
            onClick={(e) => {
              e.preventDefault()
              onSelect?.(item.id)
              document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            className={`block py-1 leading-snug transition-colors hover:text-amber-300 ${
              item.level === 3 ? 'pl-3 text-xs' : 'text-xs'
            } ${active ? 'font-medium text-amber-300' : item.level === 3 ? 'text-salt-500' : 'text-salt-300'}`}
          >
            {item.text}
          </a>
        )
      })}
    </nav>
  )
}

export function McDocDetail() {
  const { slug } = useParams()
  const doc = mc.docs.find((d) => d.slug === slug)

  if (!doc) {
    return (
      <div className="wharf-wide py-24 text-center">
        <p className="text-salt-500">这份文档不存在。</p>
        <Link to="/minecraft/docs" className="mt-4 inline-block text-sm text-amber-300">
          返回文档中心
        </Link>
      </div>
    )
  }

  return <McDocArticle doc={doc} />
}

function McDocArticle({ doc }: { doc: McDoc }) {
  const [activeId, setActiveId] = useState<string | undefined>(doc.toc?.[0]?.id)
  const lockUntil = useRef(0)

  useEffect(() => {
    setActiveId(doc.toc?.[0]?.id)
    const toc = doc.toc || []
    if (toc.length === 0) return
    let raf = 0
    const update = () => {
      raf = 0
      if (performance.now() < lockUntil.current) return
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        setActiveId(toc[toc.length - 1].id)
        return
      }
      let current: string | undefined = toc[0].id
      for (const item of toc) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= 140) current = item.id
      }
      setActiveId(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [doc.slug, doc.toc])

  const handleSelectToc = (id: string) => {
    setActiveId(id)
    lockUntil.current = performance.now() + 700
  }

  const index = sortedDocs.findIndex((d) => d.slug === doc.slug)
  const prev = index > 0 ? sortedDocs[index - 1] : null
  const next = index >= 0 && index < sortedDocs.length - 1 ? sortedDocs[index + 1] : null
  const isFaq = Boolean(doc.faqItems && doc.faqItems.length > 0)
  const hasToc = !isFaq && Boolean(doc.toc && doc.toc.length > 0)

  return (
    <div className="wharf-wide py-10 lg:py-14">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-salt-500" aria-label="面包屑">
        <Link to="/minecraft" className="hover:text-amber-300">方块世界</Link>
        <ChevronRight className="size-3" />
        <Link to="/minecraft/docs" className="hover:text-amber-300">文档中心</Link>
        <ChevronRight className="size-3" />
        <span>{doc.section}</span>
        <ChevronRight className="size-3" />
        <span className="text-salt-300">{doc.title}</span>
      </nav>

      <details className="ticket mt-6 p-4 lg:hidden">
        <summary className="cursor-pointer text-sm font-medium text-salt-100">切换文档</summary>
        <div className="mt-4 border-t border-wharf-600 pt-4">
          <DocSidebarNav currentSlug={doc.slug} />
        </div>
      </details>

      <div
        className={`mt-8 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] ${
          hasToc ? 'xl:grid-cols-[15rem_minmax(0,1fr)_14rem]' : ''
        }`}
      >
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
            <DocSidebarNav currentSlug={doc.slug} />
          </div>
        </aside>

        <article className="min-w-0">
          <header className="border-b border-wharf-600 pb-8">
            <div className="sign-kicker">{doc.section}</div>
            <h1 className="sign-title mt-3 text-3xl leading-tight sm:text-5xl">{doc.title}</h1>
            {doc.description && (
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-salt-300">{doc.description}</p>
            )}
          </header>

          {hasToc && (
            <details className="ticket mt-6 p-4 xl:hidden">
              <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-salt-100">
                <List className="size-4 text-amber-300" /> 本页目录
              </summary>
              <div className="mt-4 border-t border-wharf-600 pt-4">
                <TocList doc={doc} activeId={activeId} onSelect={handleSelectToc} />
              </div>
            </details>
          )}

          <div className="pt-8">
            {isFaq ? (
              <>
                <Prose html={doc.html} className="mb-6 text-sm text-salt-500" />
                <FaqAccordion items={doc.faqItems!} />
              </>
            ) : (
              <Prose html={doc.html} />
            )}
          </div>

          <div className="mt-16 grid gap-4 border-t border-wharf-600 pt-8 sm:grid-cols-2">
            {prev ? (
              <Link to={`/minecraft/docs/${prev.slug}`} className="ticket notice-row group p-4">
                <span className="flex items-center gap-1 text-xs text-salt-500">
                  <ArrowLeft className="size-3.5" /> 上一篇
                </span>
                <span className="sign-title mt-2 block text-lg text-salt-100 group-hover:text-amber-300">
                  {prev.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {next && (
              <Link
                to={`/minecraft/docs/${next.slug}`}
                className="ticket notice-row group p-4 text-right sm:col-start-2"
              >
                <span className="flex items-center justify-end gap-1 text-xs text-salt-500">
                  下一篇 <ArrowRight className="size-3.5" />
                </span>
                <span className="sign-title mt-2 block text-lg text-salt-100 group-hover:text-amber-300">
                  {next.title}
                </span>
              </Link>
            )}
          </div>
        </article>

        {hasToc && (
          <aside className="hidden xl:block">
            <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto border-l border-wharf-600 pl-4">
              <div className="sign-kicker mb-3">本页目录</div>
              <TocList doc={doc} activeId={activeId} onSelect={handleSelectToc} />
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
