import { ExternalLink } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { ChartScale } from '@/components/ChartDecor'
import { CopyButton } from '@/components/Bits'
import { Reveal } from '@/components/Reveal'
import { mc } from '@/content'

const steps = [
  '启动对应版本的客户端。生存服 Java 端多版本兼容；两个模组服需要各自的加载器与版本。',
  '添加服务器地址。多人游戏 → 添加服务器 → 粘贴对应地址。基岩版玩家走生存服专用端口。',
  '进服后先看出生点告示牌。想融入更快的话，在群里打声招呼，会有人来接你。',
]

export function McJoin() {
  const { config, servers } = mc
  return (
    <>
      <BerthHero code="04" label="方块世界 · 加入" title="选好世界，直接上线" subtitle="星港所有服务器均无白名单——不需要申请，不需要等审批，选好世界填上地址就能进。" />
      <div className="wharf-wide max-w-3xl py-12">
        <Reveal>
          <div className="ticket ticket-perf border-l-4 border-l-rust-500 p-5 text-sm leading-relaxed text-salt-300">
            {config.qq.note}
          </div>
        </Reveal>

        <section className="mt-12">
          <h2 className="sign-title text-2xl">通用流程</h2>
          <div className="mt-6">
            <ChartScale label="01 — 03" />
          </div>
          <div className="mt-6 space-y-5">
            {steps.map((text, i) => (
              <div key={i} className="flex items-start gap-4">
                <span className="w-7 shrink-0 pt-0.5 text-right font-num text-sm text-amber-400 tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="text-sm leading-relaxed text-salt-300">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="sign-title text-2xl">各服地址与客户端要求</h2>
          <div className="mt-6 space-y-4">
            {servers.map((server) => (
              <Reveal key={server.id}>
                <div className="ticket p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="sign-title text-lg">{server.name}</h3>
                    <span className="font-num text-xs text-salt-500">{server.version}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <code className="rounded-sm bg-wharf-950 px-3 py-1.5 font-mono text-sm text-salt-100">
                      {server.address}
                    </code>
                    <CopyButton value={server.address} />
                  </div>
                  {server.bedrockPort && (
                    <p className="mt-3 text-sm text-salt-300">
                      基岩版：地址不变，端口填{' '}
                      <code className="rounded-sm bg-wharf-950 px-1.5 py-0.5 font-mono text-xs text-amber-300">
                        {server.bedrockPort}
                      </code>
                    </p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <div className="ticket ticket-perf flex flex-col gap-6 p-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="sign-kicker">QQ GROUP</div>
              <h2 className="sign-title mt-3 text-2xl">QQ 群：{config.qq.group}</h2>
              <p className="mt-2 text-sm leading-relaxed text-salt-300">{config.qq.note}</p>
            </div>
            <a
              href={config.qq.joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 border border-amber-500 bg-amber-500 px-5 py-2.5 text-sm font-semibold text-wharf-950 transition-colors hover:bg-amber-400"
            >
              一键加群 <ExternalLink className="size-4" />
            </a>
          </div>
        </section>
      </div>
    </>
  )
}
