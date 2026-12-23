import { ArrowLeft, ArrowUp, Rss } from 'lucide-react'
import { Link } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'
import { Reveal } from '@/components/Reveal'
import { changelog } from '@/content'

export function McChangelog() {
  return (
    <>
      <BerthHero
        code="04"
        label="方块世界 · 更新日志"
        title="更新日志"
        subtitle={changelog.lead || '每一次玩法调整、模组更新与问题修复，都记在这条时间线上。'}
      />
      <div className="wharf-wide py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
            <Link
              to="/minecraft/guide"
              className="inline-flex items-center gap-1.5 text-xs text-salt-300 transition-colors hover:text-amber-300"
            >
              <ArrowLeft className="size-3.5" />
              返回指令教程
            </Link>
            <a
              href="/mc-feed.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-wharf-600 px-3 py-1 font-num text-xs text-salt-400 transition-colors hover:border-amber-500 hover:text-amber-300"
            >
              <Rss className="size-3.5" />
              RSS 订阅
            </a>
          </div>

          {changelog.entries.length === 0 ? (
            <p className="py-16 text-center text-salt-500">还没有更新记录。</p>
          ) : (
            <div className="relative border-l-2 border-wharf-700 pl-7 sm:pl-10">
              {changelog.entries.map((entry, i) => (
                <Reveal key={entry.date + entry.title} delay={Math.min(i * 0.03, 0.2)}>
                  <article className="ticket relative mb-7 p-6 last:mb-0 sm:p-8">
                    <span className="absolute top-8 -left-[35px] size-3 rounded-full border-2 border-amber-400 bg-wharf-950 sm:-left-[49px]" aria-hidden="true" />
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-num text-sm text-amber-400 tabular-nums">{entry.date.replace(/-/g, '.')}</span>
                      {entry.version && (
                        <span className="rounded-sm border border-amber-500/50 bg-amber-500/10 px-2 py-0.5 font-num text-xs text-amber-300">
                          {entry.version}
                        </span>
                      )}
                    </div>
                    <h2 className="sign-title mt-3 text-2xl leading-snug">{entry.title}</h2>
                    <Prose html={entry.body} className="mt-4 text-sm sm:text-base" />
                    {entry.migrate && (
                      <div className="mt-5 flex items-start gap-2.5 border-l-2 border-amber-500/60 bg-amber-500/5 px-4 py-3 text-xs leading-relaxed text-salt-300">
                        <ArrowUp className="mt-0.5 size-3.5 shrink-0 text-amber-400" />
                        <span>升级提示：{entry.migrate}</span>
                      </div>
                    )}
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
