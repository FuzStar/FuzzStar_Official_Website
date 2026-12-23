import { buttonVariants } from '@heroui/styles'
import { ArrowRight, ArrowUpRight, ExternalLink, Map } from 'lucide-react'
import { Link } from 'react-router'
import { ChartScale, Stamp } from '@/components/ChartDecor'
import { CopyButton } from '@/components/Bits'
import { BlurFade } from '@/components/magicui/blur-fade'
import { Reveal, TideLine } from '@/components/Reveal'
import { McStatusPanel } from '@/components/mc/McStatus'
import { mc } from '@/content'
import { cn } from '@/lib/utils'

const toneClass = {
  amber: 'border-amber-500 text-amber-300',
  sky: 'border-sea-400 text-sea-400',
  rose: 'border-rust-400 text-rust-400',
}

function ServerBadge({ server }: { server: (typeof mc.servers)[number] }) {
  return (
    <span className={cn('rounded-sm border px-2 py-0.5 font-num text-xs font-semibold', toneClass[server.tone])}>
      {server.badge}
    </span>
  )
}

export function McHome() {
  const { config, servers, news } = mc
  const [primary, ...others] = servers
  const latest = news[0]

  return (
    <>
      <header className="relative overflow-hidden border-t-4 border-amber-500 bg-wharf-950">
        <div className="chart-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="wharf-wide relative flex items-end justify-between gap-8 py-14 sm:py-20">
          <BlurFade blur="0px" offset={10} duration={0.4} className="max-w-2xl">
            <div className="sign-kicker">CHART NO. 04 / 方块世界</div>
            <h1 className="sign-title mt-4 text-5xl leading-[1.08] sm:text-7xl">{config.name}</h1>
            <p className="mt-6 text-base leading-relaxed text-salt-300">{config.intro}</p>
            <div className="mt-8 max-w-md">
              <ChartScale label="WORLD 01 — 03" />
            </div>
          </BlurFade>
          <div className="hidden shrink-0 sm:block">
            <Stamp lines={['FUZZSTAR', 'NO. 04', 'HARBOR']} />
          </div>
        </div>
      </header>

      <div className="wharf-wide bg-wharf-900 py-12">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <Reveal>
            <div className="sign-kicker">THREE WORLDS</div>
            <h2 className="sign-title mt-3 text-3xl">三个世界，三种脾气</h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-salt-300">
              {config.slogan}。无白名单，选好想玩的服，填上地址就能进。
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <CopyButton value={primary.address} label={`复制 ${primary.address}`} />
              <Link
                to="/minecraft/join"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'gap-2 border-wharf-500 text-salt-100 hover:border-amber-500 hover:text-amber-300',
                )}
              >
                加入说明 <ArrowRight className="size-4" />
              </Link>
              {config.blueMapUrl && (
                <a
                  href={config.blueMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-amber-300 hover:text-amber-400"
                >
                  <Map className="size-4" /> 在线地图
                </a>
              )}
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <McStatusPanel />
          </Reveal>
        </div>
      </div>

      <div className="wharf-wide bg-wharf-900">
        <TideLine />
      </div>

      <section className="wharf-wide bg-wharf-900 py-14">
        <div className="grid gap-5 lg:grid-cols-2">
          <Reveal className="lg:col-span-2">
            <article className="ticket ticket-perf overflow-hidden">
              {primary.image && (
                <img src={primary.image} alt={primary.imageAlt || ''} loading="lazy" className="h-48 w-full object-cover sm:h-60" />
              )}
              <div className="flex flex-col gap-8 p-6 lg:flex-row lg:gap-12">
                <div className="flex flex-col lg:w-2/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ServerBadge server={primary} />
                    <span className="font-num text-xs text-salt-500">{primary.nickname}</span>
                  </div>
                  <h3 className="sign-title mt-3 text-2xl">{primary.name}</h3>
                  <p className="mt-1 font-num text-sm text-amber-400">{primary.tagline}</p>
                  <p className="mt-4 text-sm leading-relaxed text-salt-300">{primary.description}</p>
                  <div className="mt-auto pt-6">
                    <div className="border-t border-wharf-600 pt-4">
                      <div className="font-mono text-xs text-salt-300">{primary.address}</div>
                      {primary.bedrockPort && (
                        <div className="mt-1 font-mono text-xs text-salt-500">
                          基岩版同地址 · 端口 {primary.bedrockPort}
                        </div>
                      )}
                      <div className="mt-3">
                        <CopyButton value={primary.address} />
                      </div>
                    </div>
                  </div>
                </div>
                <ul className="m-0 grid list-none content-start gap-x-8 gap-y-2.5 p-0 text-sm sm:grid-cols-2 lg:w-3/5 lg:self-center">
                  {primary.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-salt-300">
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-amber-500 opacity-70" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </Reveal>

          {others.map((server, i) => (
            <Reveal key={server.id} delay={0.06 * (i + 1)}>
              <article className="ticket flex h-full flex-col overflow-hidden">
                {server.image && (
                  <img src={server.image} alt={server.imageAlt || ''} loading="lazy" className="h-40 w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ServerBadge server={server} />
                    <span className="font-num text-xs text-salt-500">{server.nickname}</span>
                  </div>
                  <h3 className="sign-title mt-3 text-xl">{server.name}</h3>
                  <p className="mt-1 font-num text-sm text-amber-400">{server.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-salt-300">{server.description}</p>
                  <ul className="m-0 mt-4 list-none space-y-1.5 p-0 text-sm">
                    {server.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-salt-300">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-amber-500 opacity-70" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-4">
                    <div className="border-t border-wharf-600 pt-4">
                      <div className="font-mono text-xs text-salt-300">{server.address}</div>
                      <div className="mt-3">
                        <CopyButton value={server.address} />
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {latest && (
        <section className="wharf-wide bg-wharf-950 py-12">
          <div className="sign-kicker">LATEST / {latest.tag}</div>
          <Link
            to={`/minecraft/news/${latest.slug}`}
            className="ticket notice-row group mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4"
          >
            <span className="font-num text-xs text-amber-400 tabular-nums">{latest.date}</span>
            <span className="text-base text-salt-50 transition-colors group-hover:text-amber-300">{latest.title}</span>
            <ArrowUpRight className="notice-row-arrow ml-auto size-4 shrink-0 text-amber-400" />
          </Link>
        </section>
      )}

      <section className="wharf-wide bg-wharf-950 pb-16">
        <div className="ticket ticket-perf flex flex-col gap-8 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="sign-kicker">JOIN</div>
            <h2 className="sign-title mt-3 text-2xl">加入只要两步</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="font-num text-sm text-amber-400">01</span>
                <p className="text-sm leading-relaxed text-salt-300">无白名单，选好想玩的服，直接填地址进去</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-num text-sm text-amber-400">02</span>
                <p className="text-sm leading-relaxed text-salt-300">建议顺手加个 QQ 群，公告和活动都在那里</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/minecraft/join"
              className={cn(
                buttonVariants({ variant: 'primary', size: 'md' }),
                'gap-2 bg-amber-500 font-semibold text-wharf-950 hover:bg-amber-400',
              )}
            >
              完整加入说明 <ArrowRight className="size-4" />
            </Link>
            <a
              href={config.qq.joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-amber-300 hover:text-amber-400"
            >
              QQ 群 {config.qq.group} <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
