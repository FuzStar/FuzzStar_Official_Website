import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Reveal } from '@/components/Reveal'
import { mc } from '@/content'

export function McRules() {
  const { sections, ladder, notice } = mc.rules
  return (
    <>
      <BerthHero
        code="04"
        label="方块世界 · 规则"
        title="服务器规则"
        subtitle="星港相信成年人的自觉：把别人的世界当成自己的世界来尊重。下面是具体的展开。"
      />
      <div className="wharf-wide max-w-3xl py-12">
        {sections.map((section, i) => (
          <section key={section.title} className={i === 0 ? '' : 'mt-14'}>
            <Reveal>
              <div className="flex items-baseline gap-4">
                <span className="font-num text-sm text-amber-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="sign-title text-2xl">{section.title}</h2>
                <span className="h-px flex-1 bg-wharf-600" />
              </div>
            </Reveal>
            <div className="mt-6 space-y-3">
              {section.items.map((item, j) => (
                <Reveal key={item.title} delay={j * 0.04}>
                  <div className="ticket p-5">
                    <h3 className="text-base font-medium text-salt-50">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-salt-300">{item.detail}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        ))}

        <section className="mt-14">
          <Reveal>
            <div className="flex items-baseline gap-4">
              <span className="font-num text-sm text-amber-400">04</span>
              <h2 className="sign-title text-2xl">违规处理</h2>
              <span className="h-px flex-1 bg-wharf-600" />
            </div>
          </Reveal>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {ladder.map((step, i) => (
              <Reveal key={step.level} delay={i * 0.05}>
                <div className="ticket bg-wharf-800 p-5">
                  <div className="font-num text-xs text-salt-500">{step.level}</div>
                  <div className="sign-title mt-2 text-lg">{step.action}</div>
                  <p className="mt-2 text-sm leading-relaxed text-salt-300">{step.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <p className="mt-10 border-l-2 border-rust-500 pl-4 text-sm leading-relaxed text-salt-500">{notice}</p>

        <Link
          to="/minecraft/bans"
          className="ticket notice-row mt-6 flex items-center justify-between gap-4 p-5"
        >
          <span className="text-sm">
            <span className="font-medium text-salt-50">处罚全程公示</span>
            <span className="text-salt-500"> —— 处罚数据库直连，无黑箱操作</span>
          </span>
          <ArrowUpRight className="notice-row-arrow size-4 shrink-0 text-amber-400" />
        </Link>
      </div>
    </>
  )
}
