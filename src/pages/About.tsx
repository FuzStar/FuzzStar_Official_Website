import { useMemo } from 'react'
import { Link } from 'react-router'
import { about, mc, timeline } from '@/content'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'
import { useScrollSpy } from '@/hooks/useScrollSpy'

export function About() {
  const ids = useMemo(() => about.sections.map((_, i) => `section-${i}`), [])
  const { activeId, select } = useScrollSpy(ids)

  return (
    <div className="wharf-wide">
      <BerthHero code="01" label="关于" title="关于我们" subtitle={about.lead} />
      <div className="grid gap-10 py-12 lg:grid-cols-[200px_1fr]">
        {about.sections.length > 0 && (
          <aside className="hidden lg:block">
            <nav className="sticky top-24 border-l border-wharf-600 pl-5" aria-label="目录">
              <p className="sign-kicker mb-5">目录</p>
              <ul className="space-y-3.5">
                {about.sections.map((section, i) => (
                  <li key={section.title}>
                    <a
                      href={`#section-${i}`}
                      aria-current={activeId === `section-${i}` ? 'location' : undefined}
                      onClick={(e) => {
                        e.preventDefault()
                        select(`section-${i}`)
                        document.getElementById(`section-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                      className={`group flex items-baseline gap-3 text-sm transition-colors hover:text-amber-300 ${
                        activeId === `section-${i}` ? 'font-medium text-amber-300' : 'text-salt-300'
                      }`}
                    >
                      <span className="font-mono text-xs text-amber-600 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}
        <div className="space-y-14">
          {about.sections.map((section, i) => (
            <section key={section.title} id={`section-${i}`} className="scroll-mt-28">
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-sm text-amber-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="sign-title text-2xl">{section.title}</h2>
              </div>
              <Prose html={section.body} className="mt-5 max-w-2xl text-base" />
            </section>
          ))}

          <div className="grid gap-4 border-t border-wharf-600 pt-10 sm:grid-cols-2 lg:grid-cols-3">
            <Link to="/charter" className="group border border-wharf-600 bg-wharf-950 p-5 transition-colors hover:border-amber-500/60">
              <div className="sign-kicker text-xs text-amber-400">CHARTER · 草案公示</div>
              <div className="sign-title mt-2 text-xl group-hover:text-amber-300">组织章程 →</div>
              <p className="mt-2 text-sm leading-relaxed text-salt-400">成员与干事的区别、六部门职责、议事表决、申诉与资产原则，全文公开征求意见。</p>
            </Link>
            <Link to="/terms" className="group border border-wharf-600 bg-wharf-950 p-5 transition-colors hover:border-amber-500/60">
              <div className="sign-kicker text-xs text-amber-400">COMMUNITY PACT</div>
              <div className="sign-title mt-2 text-xl group-hover:text-amber-300">社区公约 →</div>
              <p className="mt-2 text-sm leading-relaxed text-salt-400">相处方式、内容边界、隐私说明与版权约定——几条大家都要守的底线。</p>
            </Link>
            {mc.config.afdian?.url && (
              <a
                href={mc.config.afdian.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group border border-wharf-600 bg-wharf-950 p-5 transition-colors hover:border-amber-500/60"
              >
                <div className="sign-kicker text-xs text-amber-400">AFDIAN · 爱发电</div>
                <div className="sign-title mt-2 text-xl group-hover:text-amber-300">支持我们 →</div>
                <p className="mt-2 text-sm leading-relaxed text-salt-400">服务器、域名和开发都在持续投入。喜欢星港的话，请作者喝杯奶茶。</p>
              </a>
            )}
          </div>
        </div>
      </div>

      {timeline.milestones.length > 0 && (
        <section className="border-t border-wharf-600 py-14">
          <div className="flex items-center gap-4">
            <h2 className="sign-kicker shrink-0">社区大事记 · MILESTONES</h2>
            <span className="h-px flex-1 bg-wharf-600" />
            <span className="font-num text-xs text-salt-300 tabular-nums">{timeline.milestones.length}</span>
          </div>
          <ol className="mt-10 max-w-2xl">
            {timeline.milestones.map((m) => (
              <li key={`${m.date}-${m.title}`} className="relative flex gap-6">
                <span className="w-24 shrink-0 pt-0.5 font-num text-sm text-amber-400 tabular-nums">{m.date}</span>
                <div className="relative flex-1 border-l border-wharf-600 pb-8 pl-6 last:pb-0">
                  <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border border-amber-500 bg-wharf-900" />
                  <h3 className="sign-title text-lg text-salt-50">{m.title}</h3>
                  {m.desc && <p className="mt-1.5 text-sm leading-relaxed text-salt-300">{m.desc}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
