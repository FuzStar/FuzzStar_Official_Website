import { ArrowUp } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { CopyButton, Prose } from '@/components/Bits'
import { Reveal } from '@/components/Reveal'
import { changelog, minecraftGuide } from '@/content'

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

export function McGuide() {
  return (
    <>
      <BerthHero code="04" label="方块世界 · 指令" title="指令教程" subtitle={minecraftGuide.lead} />
      <div className="wharf-wide max-w-3xl py-12">
        <div className="space-y-12">
          {minecraftGuide.sections.map((section, i) => (
            <section key={section.id} id={section.id} className="scroll-mt-28">
              <Reveal>
                <div className="flex items-baseline gap-4">
                  <span className="font-num text-sm text-amber-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  <h2 className="sign-title text-2xl">{section.title}</h2>
                </div>
              </Reveal>
              {section.lead && <p className="mt-3 text-sm text-salt-300">{section.lead}</p>}
              <div className="mt-6 space-y-6">
                {section.groups.map((group) => (
                  <div key={group.title}>
                    {group.title && <h3 className="sign-kicker mb-3">{group.title}</h3>}
                    <div className="space-y-2">
                      {group.entries.map((entry, j) => (
                        <div key={`${entry.cmd}-${j}`} className="ticket p-3">
                          {entry.cmd && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <code className="break-all font-mono text-sm">
                                {cmdSegs(entry.cmd).map((seg, k) => (
                                  <span key={k} className={segClass(seg.kind)}>{seg.text}</span>
                                ))}
                              </code>
                              <CopyButton value={entry.cmd} label="复制" />
                            </div>
                          )}
                          <Prose html={entry.desc} className="mt-2 text-sm" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {section.note && <Prose html={section.note} className="mt-5 border-l-2 border-amber-500 pl-4 text-sm" />}
            </section>
          ))}
        </div>

        {changelog.entries.length > 0 && (
          <section className="mt-16 border-t border-wharf-600 pt-12">
            <h2 className="sign-title text-2xl">更新日志</h2>
            {changelog.lead && <p className="mt-2 text-sm text-salt-300">{changelog.lead}</p>}
            <div className="mt-8 space-y-6">
              {changelog.entries.map((entry) => (
                <div key={entry.date + entry.title} className="border-l border-wharf-500 pl-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-num text-xs text-salt-500 tabular-nums">{entry.date.replace(/-/g, '.')}</span>
                    {entry.version && (
                      <span className="rounded-sm border border-amber-500/50 px-2 py-0.5 font-num text-xs text-amber-300">
                        {entry.version}
                      </span>
                    )}
                  </div>
                  <h3 className="sign-title mt-2 text-lg">{entry.title}</h3>
                  <Prose html={entry.body} className="mt-2 text-sm" />
                  {entry.migrate && (
                    <div className="mt-3 flex items-start gap-2 border-l-2 border-amber-500/60 pl-3 text-xs leading-relaxed text-salt-300">
                      <ArrowUp className="mt-0.5 size-3.5 shrink-0 text-amber-400" />
                      <span>升级提示：{entry.migrate}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}
