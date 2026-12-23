import { about } from '@/content'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'

export function About() {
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
                      className="group flex items-baseline gap-3 text-sm text-salt-300 transition-colors hover:text-amber-300"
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
        </div>
      </div>
    </div>
  )
}
