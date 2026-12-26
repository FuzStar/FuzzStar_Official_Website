import { ArrowRight } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'
import { terms } from '@/content'
import { useScrollSpy } from '@/hooks/useScrollSpy'

export function Terms() {
  const ids = useMemo(() => terms.sections.map((_, i) => `section-${i}`), [terms.sections])
  const { activeId, select } = useScrollSpy(ids)

  return (
    <div className="wharf-wide">
      <BerthHero code="08" label="公约" title="社区公约" subtitle={terms.lead} />
      <div className="grid gap-10 py-12 lg:grid-cols-[200px_1fr]">
        {terms.sections.length > 0 && (
          <aside className="hidden lg:block">
            <nav className="sticky top-24 border-l border-wharf-600 pl-5" aria-label="目录">
              <p className="sign-kicker mb-5">目录</p>
              <ul className="space-y-3.5">
                {terms.sections.map((section, i) => (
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
        <div className="max-w-2xl space-y-14">
          {terms.sections.map((section, i) => (
            <section key={section.title} id={`section-${i}`} className="scroll-mt-28">
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-sm text-amber-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="sign-title text-2xl">{section.title}</h2>
              </div>
              <Prose html={section.body} className="mt-5 text-base" />
            </section>
          ))}

          <Link to="/community-rules" className="group flex items-center justify-between gap-4 border border-wharf-600 bg-wharf-950 p-5 transition-colors hover:border-amber-500/60">
            <div>
              <div className="sign-kicker text-xs text-amber-400">COMMUNITY RULES</div>
              <div className="sign-title mt-1 text-xl group-hover:text-amber-300">社群管理规定</div>
              <p className="mt-1 text-sm text-salt-500">QQ 群与频道的完整规则：绝对红线、内容分级、版权保护、约稿交易与处罚申诉。</p>
            </div>
            <ArrowRight className="size-5 shrink-0 text-salt-500 transition-transform group-hover:translate-x-1 group-hover:text-amber-300" />
          </Link>

          <Link to="/charter" className="group flex items-center justify-between gap-4 border border-wharf-600 bg-wharf-950 p-5 transition-colors hover:border-amber-500/60">
            <div>
              <div className="sign-kicker text-xs text-amber-400">ORGANIZATION CHARTER</div>
              <div className="sign-title mt-1 text-xl group-hover:text-amber-300">组织章程（草案公示版）</div>
              <p className="mt-1 text-sm text-salt-500">公约管日常相处，章程管组织怎么运转、怎么议事和申诉。</p>
            </div>
            <ArrowRight className="size-5 shrink-0 text-salt-500 transition-transform group-hover:translate-x-1 group-hover:text-amber-300" />
          </Link>
        </div>
      </div>
    </div>
  )
}
