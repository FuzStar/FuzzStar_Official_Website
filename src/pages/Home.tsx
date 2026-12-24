import { buttonVariants } from '@heroui/styles'
import { ArrowRight, ArrowUpRight, ChevronDown, Flame, Sparkles } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ChartScale, TideGauge } from '@/components/ChartDecor'
import { ServerShowcase } from '@/components/ServerShowcase'
import { BlurFade } from '@/components/magicui/blur-fade'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { Reveal, TideLine } from '@/components/Reveal'
import { members, notices, site } from '@/content'
import { cn } from '@/lib/utils'
import { siteNav } from '@/nav'

const HarborScene = lazy(() => import('@/scene/HarborScene').then((m) => ({ default: m.HarborScene })))

const NY_TARGET = new Date('2027-01-01T00:00:00+08:00').getTime()
const SF_TARGET = new Date('2027-02-06T00:00:00+08:00').getTime()
const SF_BANNER_UNTIL = new Date('2027-02-08T00:00:00+08:00').getTime()

function NewYearBanner() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (now >= SF_BANNER_UNTIL) return
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [now])
  if (now >= SF_BANNER_UNTIL) return null

  const isSpring = now >= NY_TARGET
  const target = isSpring ? SF_TARGET : NY_TARGET
  const diff = target - now
  const arrived = diff <= 0
  const days = Math.floor(Math.abs(diff) / 86400000)
  const hours = Math.floor((Math.abs(diff) % 86400000) / 3600000)
  const minutes = Math.floor((Math.abs(diff) % 3600000) / 60000)

  return (
    <section className="wharf-wide relative bg-wharf-900 pt-14">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
        <Link
          to={isSpring ? '/spring-festival' : '/new-year'}
          className="group flex flex-1 flex-col gap-4 border border-amber-500/40 bg-wharf-950/90 p-5 transition-colors hover:border-amber-400 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-center gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center border border-amber-500/40 bg-amber-500/10 text-amber-300">
              <Sparkles className="size-5" />
            </span>
            <div>
              <div className="sign-kicker text-xs text-amber-400">
                {isSpring ? 'LUNAR NEW YEAR · 丁未羊年正月初一' : 'NEW YEAR VOYAGE · 2026 → 2027'}
              </div>
              <div className="sign-title mt-1 text-xl group-hover:text-amber-300 sm:text-2xl">
                {arrived
                  ? isSpring
                    ? '丁未羊年新春 · 快乐'
                    : '2027 已到港 · 新年快乐'
                  : isSpring
                    ? '夜港春节倒计时 · 一起来过年'
                    : '夜港跨年倒计时 · 一起来守岁'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-6 sm:justify-end">
            <div className="font-num text-lg text-salt-100 tabular-nums sm:text-xl">
              {arrived ? (
                <span className="text-amber-300">{isSpring ? '新春欢迎登船' : '2027 欢迎靠岸'}</span>
              ) : (
                <>
                  <span className="text-amber-300">{days}</span> 天 <span className="text-amber-300">{hours}</span> 时{' '}
                  <span className="text-amber-300">{minutes}</span> 分
                </>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-salt-400 transition-colors group-hover:text-amber-300">
              进入页面
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
        <Link
          to={isSpring ? '/new-year' : '/spring-festival'}
          className="flex shrink-0 items-center justify-between gap-3 border border-wharf-600 bg-wharf-950/70 px-5 py-3 text-xs text-salt-300 transition-colors hover:border-amber-500/60 hover:text-amber-300 lg:flex-col lg:items-start lg:justify-center lg:gap-1.5 lg:px-6"
        >
          <span className="text-salt-500">{isSpring ? '刚过去的元旦' : '紧接着还有'}</span>
          <span className="font-num text-sm text-amber-300">{isSpring ? '元旦跨年记录 →' : '春节倒计时（2月6日）→'}</span>
        </Link>
      </div>
    </section>
  )
}

function MemorialBanner() {
  const getBeijingDate = () => {
    const t = Date.now()
    return new Date(t + (8 * 3600 + new Date(t).getTimezoneOffset() * 60) * 1000)
  }
  const [ymd, setYmd] = useState(() => {
    const d = getBeijingDate()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  useEffect(() => {
    if (ymd !== '2026-12-24') return
    const timer = setInterval(() => {
      const d = getBeijingDate()
      setYmd(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
    }, 60000)
    return () => clearInterval(timer)
  }, [ymd])
  if (ymd !== '2026-12-24') return null

  return (
    <section className="wharf-wide relative bg-wharf-900 pt-10">
      <Link
        to="/changjinhu"
        className="group flex flex-wrap items-center justify-between gap-4 border border-slate-600/60 bg-[#101622] px-6 py-4 transition-colors hover:border-slate-400/60"
      >
        <div className="flex items-center gap-3 text-slate-200">
          <Flame className="size-4 text-amber-200/80" />
          <span className="text-sm tracking-wide sm:text-base">今天是长津湖战役胜利76周年纪念日</span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-slate-400 transition-colors group-hover:text-slate-200">
          进入纪念专页
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
        </span>
      </Link>
    </section>
  )
}

const stats = [
  { label: '工作团队', value: members.length, unit: '人' },
  { label: '动态档案', value: notices.length, unit: '篇' },
]

export function Home() {
  const [activeBerth, setActiveBerth] = useState<string | null>(null)

  return (
    <>
      <section className="relative isolate overflow-hidden bg-wharf-900">
        <div className="chart-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <Suspense fallback={null}>
          <HarborScene mode="full" externalHovered={activeBerth} />
        </Suspense>
        {/* pointer-events-none：让点击穿透到 3D 场景（泊位、灯塔），交互元素单独恢复 */}
        <div className="wharf-wide pointer-events-none relative flex min-h-[92vh] flex-col justify-between pt-16">
          <div className="max-w-4xl">
            <BlurFade blur="0px" offset={8} duration={0.35} delay={0.04}>
              <div className="flex items-center gap-4">
                <span className="inline-block bg-rust-500 px-3 py-1 font-num text-xs font-semibold text-salt-50">
                  {site.org.badge}
                </span>
                <span className="font-num text-xs tracking-widest text-salt-500">CHART NO. 00 / HARBOR</span>
              </div>
            </BlurFade>
            <h1 className="sign-title hero-display mt-10">
              {site.org.tagline.split('，').map((line, i) => (
                <BlurFade key={i} blur="0px" offset={14} duration={0.5} delay={0.1 + i * 0.14} className="block">
                  {line}{i < site.org.tagline.split('，').length - 1 ? '，' : ''}
                </BlurFade>
              ))}
            </h1>
            <div className="mt-8 max-w-md">
              <ChartScale label="00 — 06" />
            </div>
            <BlurFade blur="0px" offset={8} duration={0.4} delay={0.4}>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-salt-300">{site.org.intro}</p>
            </BlurFade>
            <BlurFade blur="0px" offset={8} duration={0.4} delay={0.5}>
              <div className="pointer-events-auto mt-9 flex max-w-2xl flex-wrap items-center gap-2">
                <span className="mr-1.5 font-num text-[11px] tracking-widest text-salt-500">泊位签</span>
                {siteNav.slice(1).map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onMouseEnter={() => setActiveBerth(item.code)}
                    onMouseLeave={() => setActiveBerth(null)}
                    onFocus={() => setActiveBerth(item.code)}
                    onBlur={() => setActiveBerth(null)}
                    className={`border px-2.5 py-1 text-xs backdrop-blur-sm transition-all duration-150 ${
                      activeBerth === item.code
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-wharf-600/90 bg-wharf-950/65 text-salt-300 hover:border-amber-500/50 hover:text-amber-300'
                    }`}
                  >
                    <span className="mr-1.5 font-num text-[10px] text-amber-400/80">{item.code}</span>
                    {item.label}
                  </Link>
                ))}
              </div>
            </BlurFade>
          </div>

          <div className="pointer-events-auto -mx-5 mt-16 border-t-2 border-amber-500 bg-wharf-950/95 sm:-mx-8 lg:-mx-16">
            <div className="wharf-wide flex flex-col gap-6 py-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="flex items-baseline gap-2.5">
                    <span className="font-num text-2xl font-semibold text-amber-300 tabular-nums">
                      <NumberTicker value={stat.value} className="text-amber-300" />
                      {stat.unit}
                    </span>
                    <span className="text-xs text-salt-500">{stat.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/join"
                  className={cn(
                    buttonVariants({ variant: 'primary', size: 'md' }),
                    'gap-2 bg-amber-500 font-semibold text-wharf-950 hover:bg-amber-400',
                  )}
                >
                  加入社区
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/about"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'md' }),
                    'gap-2 border-wharf-500 text-salt-100 hover:border-amber-500 hover:text-amber-300',
                  )}
                >
                  了解我们
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="wharf-wide relative bg-wharf-900">
        <TideLine />
      </div>

      <MemorialBanner />
      <NewYearBanner />

      <section className="wharf-wide relative bg-wharf-900 py-20">
        <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
          <Reveal>
            <div className="sign-kicker">BERTHS</div>
            <h2 className="sign-title mt-3 text-3xl">泊位导览</h2>
            <p className="mt-3 text-sm leading-relaxed text-salt-500">点击航标或选择泊位，前往对应区域</p>
          </Reveal>
          <div className="space-y-3">
            {siteNav.slice(1).map((item, i) => (
              <Reveal key={item.to} delay={i * 0.05}>
                <Link
                  to={item.to}
                  className="ticket ticket-stub berth-row group flex items-center justify-between px-6 py-5"
                >
                  <div className="flex items-baseline gap-6">
                    <span className="berth-row-num font-num text-3xl font-bold text-amber-400 tabular-nums">{item.code}</span>
                    <span className="sign-title text-2xl transition-colors group-hover:text-amber-300">
                      {item.label}
                    </span>
                  </div>
                  <ArrowUpRight className="size-5 text-salt-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-300" />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="relative bg-wharf-950 py-20">
        <div className="wharf-wide">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <div className="sign-kicker">MINECRAFT HARBOR</div>
                <h2 className="sign-title mt-3 text-3xl">方块世界 · 三个泊位</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-salt-500">
                  生存安家、幻形冒险、兽化剧情——选一个泊位靠岸，灯亮着就是海上有人回应。
                </p>
              </div>
              <Link to="/minecraft" className="inline-flex items-center gap-1 text-sm text-amber-300 hover:text-amber-400">
                进入方块世界子站
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </Reveal>
          <div className="mt-10">
            <ServerShowcase />
          </div>
        </div>
      </section>

      <section className="relative bg-wharf-900 py-20">
        <div className="wharf-wide">
          <Reveal>
            <div className="sign-kicker">TIDE GAUGE</div>
            <h2 className="sign-title mt-3 text-3xl">港区实时状态</h2>
          </Reveal>
          <Reveal delay={0.08} className="mt-8">
            <TideGauge />
          </Reveal>
        </div>

        <div className="wharf-wide mt-20 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="border-l-4 border-rust-500 pl-6">
            <div className="sign-kicker">LATEST</div>
            <h2 className="sign-title mt-3 text-3xl">入港通告</h2>
            <div className="mt-8 space-y-4">
              {notices.slice(0, 3).map((notice, i) => (
                <Reveal key={notice.slug} delay={i * 0.05}>
                  <Link
                    to={`/news/${notice.slug}`}
                    className="ticket notice-row group flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="min-w-0">
                      <div className="font-num text-xs text-salt-500 tabular-nums">{notice.date.replace(/-/g, '.')}</div>
                      <div className="mt-1 truncate text-base text-salt-100 transition-colors group-hover:text-amber-300">
                        {notice.title}
                      </div>
                    </div>
                    <ArrowUpRight className="notice-row-arrow size-4 shrink-0 text-amber-400" />
                  </Link>
                </Reveal>
              ))}
            </div>
            <Link to="/news" className="mt-6 inline-flex items-center gap-1 text-sm text-amber-300 hover:text-amber-400">
              全部记录 <ArrowRight className="size-3.5" />
            </Link>
          </Reveal>

          <Reveal delay={0.1} className="ticket flex flex-col justify-between bg-wharf-800 p-8">
            <div>
              <div className="sign-kicker">PARTNERSHIP</div>
              <p className="sign-title mt-4 text-2xl leading-snug">{site.collaborationLead}</p>
            </div>
            <Link to="/friends" className="mt-10 inline-flex items-center gap-2 text-sm text-amber-300 hover:text-amber-400">
              友链与合作 <ArrowRight className="size-4" />
            </Link>
          </Reveal>
        </div>
        <div className="wharf-wide mt-16 flex items-center gap-3 font-mono text-xs text-salt-500">
          <span className="h-px w-10 bg-wharf-500" />
          <span>点击航标 · 移动光标 · 向下滚动</span>
          <ChevronDown className="size-4 text-amber-400" />
        </div>
      </section>
    </>
  )
}
