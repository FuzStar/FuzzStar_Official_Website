import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Anchor, ArrowRight, Check, Copy, Flame, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ChartScale, Stamp } from '@/components/ChartDecor'

type Variant = 'new-year' | 'spring-festival'

interface FestivalPreset {
  targetTs: number
  progressStartTs: number
  progressLabel: string
  kicker: string
  bgText: string
  title: string
  arrivedTitle: string
  desc: string
  arrivedDesc: string
  countdownKicker: string
  greeting: string
  arrivedBody: string
  hoursUnitLabel: string
  stamp: [string, string, string]
  arrivedStamp: [string, string, string]
  path: string
  shortLink: string
  copyTag: string
  copyBefore: string
  copyAfter: string
  fireworkColors: string[]
  accentNote?: string
}

const PRESETS: Record<Variant, FestivalPreset> = {
  'new-year': {
    targetTs: new Date('2027-01-01T00:00:00+08:00').getTime(),
    progressStartTs: new Date('2026-01-01T00:00:00+08:00').getTime(),
    progressLabel: '2026 航程',
    kicker: 'NEW YEAR VOYAGE · 2026 → 2027',
    bgText: '2027',
    title: '夜港跨年倒计时',
    arrivedTitle: '2027 · 已到港',
    desc: '目标时刻：2027 年 1 月 1 日 00:00:00（北京时间 UTC+8），与你在何处无关。',
    arrivedDesc: '旧岁的最后一盏船灯已经靠岸，2027 年的海图正式展开。',
    countdownKicker: 'COUNTDOWN TO MIDNIGHT · UTC+8',
    greeting: '新年快乐，2027 欢迎靠岸。',
    arrivedBody: '感谢这一年你在星绒社区留下的每一次聊天、每一次建设和每一份热爱。新的一年，灯还亮着，船还开着。',
    hoursUnitLabel: '已进入 2027 第',
    stamp: ['FUZZSTAR', 'VOYAGE', '2027'],
    arrivedStamp: ['HAPPY', 'NEW YEAR', '2027'],
    path: '/new-year',
    shortLink: 'fuzstar.org/2027',
    copyTag: '夜港跨年',
    copyBefore: '距离 2027 年还有',
    copyAfter: '2027 已到港！新年快乐，愿新的一年在海港也能相遇',
    fireworkColors: ['#e8a838', '#c4553b', '#f2eadc', '#f5c969'],
  },
  'spring-festival': {
    targetTs: new Date('2027-02-06T00:00:00+08:00').getTime(),
    progressStartTs: new Date('2026-02-17T00:00:00+08:00').getTime(),
    progressLabel: '丙午马年航程',
    kicker: 'LUNAR NEW YEAR · 丁未羊年正月初一',
    bgText: '除夕',
    title: '夜港春节倒计时',
    arrivedTitle: '新春 · 已到港',
    desc: '目标时刻：2027 年 2 月 6 日 00:00:00（北京时间 UTC+8），除夕为 2 月 5 日。守岁守到正月初一第一秒。',
    arrivedDesc: '爆竹声落，丁未羊年正式开航。旧岁的风浪都算过去了。',
    countdownKicker: 'COUNTDOWN TO LUNAR NEW YEAR · UTC+8',
    greeting: '新春快乐，丁未羊年欢迎登船。',
    arrivedBody: '红灯笼挂上港区的桅杆，年夜饭的香气飘进夜港。新的一年，愿大家平安顺遂、有伴同行、永远有船可归。',
    hoursUnitLabel: '新春已过去',
    stamp: ['FUZZSTAR', 'SPRING', '丁未羊年'],
    arrivedStamp: ['HAPPY', 'LUNAR YEAR', '丁未'],
    path: '/spring-festival',
    shortLink: 'fuzstar.org/chunjie',
    copyTag: '春节守岁',
    copyBefore: '距离丁未羊年正月初一（2027年2月6日）还有',
    copyAfter: '2027 丁未羊年正月初一到港！新春快乐，愿新年灯常亮、船常开',
    fireworkColors: ['#c4553b', '#e8a838', '#ef6a4c', '#f5c969'],
    accentNote: '除夕 2027.02.05 · 正月初一 2027.02.06 · 丁未羊年',
  },
}

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, '0')
}

interface Firework {
  id: number
  x: number
  y: number
  color: string
  rays: { angle: number; dist: number }[]
}

function makeFirework(id: number, colors: string[]): Firework {
  const rays = Array.from({ length: 20 }, (_, i) => ({
    angle: (360 / 20) * i + (Math.random() * 8 - 4),
    dist: 110 + Math.random() * 90,
  }))
  return {
    id,
    x: 12 + Math.random() * 76,
    y: 10 + Math.random() * 28,
    color: colors[id % colors.length],
    rays,
  }
}

function FestivalCountdown({ variant }: { variant: Variant }) {
  const preset = PRESETS[variant]
  const { targetTs, progressStartTs } = preset
  const reduced = useReducedMotion()
  const [now, setNow] = useState(() => Date.now())
  const [fireworks, setFireworks] = useState<Firework[]>([])
  const [copied, setCopied] = useState(false)
  const idRef = useRef(0)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const timers = timersRef.current
    return () => timers.forEach(clearTimeout)
  }, [])

  const diff = targetTs - now
  const arrived = diff <= 0
  const absDiff = Math.abs(diff)
  const days = Math.floor(absDiff / 86400000)
  const hours = Math.floor((absDiff % 86400000) / 3600000)
  const minutes = Math.floor((absDiff % 3600000) / 60000)
  const seconds = Math.floor((absDiff % 60000) / 1000)

  const yearProgress = Math.min(100, Math.max(0, ((now - progressStartTs) / (targetTs - progressStartTs)) * 100))
  const beijingClock = new Date(now + (8 * 3600 + new Date(now).getTimezoneOffset() * 60) * 1000)
    .toTimeString()
    .slice(0, 8)

  const launchFirework = () => {
    const id = ++idRef.current
    const fw = makeFirework(id, preset.fireworkColors)
    setFireworks((prev) => [...prev.slice(-3), fw])
    const timer = setTimeout(() => {
      setFireworks((prev) => prev.filter((item) => item.id !== fw.id))
    }, 2600)
    timersRef.current.push(timer)
  }

  const copyCountdown = async () => {
    const text = arrived
      ? `【星绒社区 · ${preset.copyTag}】${preset.copyAfter} → https://fuzstar.org${preset.path}`
      : `【星绒社区 · ${preset.copyTag}倒计时】${preset.copyBefore} ${days} 天 ${hours} 小时 ${minutes} 分 ${seconds} 秒！一起来夜港守岁 → https://fuzstar.org${preset.path}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  const cells = [
    { value: String(days), label: '天', en: 'DAYS' },
    { value: pad(hours), label: '时', en: 'HOURS' },
    { value: pad(minutes), label: '分', en: 'MINUTES' },
    { value: pad(seconds), label: '秒', en: 'SECONDS' },
  ]

  return (
    <div className="relative isolate min-h-[calc(100vh-8rem)] overflow-hidden bg-wharf-950 py-12 sm:py-16">
      <style>{`
        @keyframes harbor-beam-sweep {
          0% { transform: rotate(-28deg); opacity: 0.35; }
          50% { transform: rotate(26deg); opacity: 0.75; }
          100% { transform: rotate(-28deg); opacity: 0.35; }
        }
        .harbor-beam {
          background: conic-gradient(from 170deg at 50% 100%, transparent 0deg, rgba(232,168,56,0.14) 10deg, transparent 24deg);
          animation: harbor-beam-sweep 11s ease-in-out infinite;
          transform-origin: 50% 100%;
        }
        @media (prefers-reduced-motion: reduce) {
          .harbor-beam { animation: none; opacity: 0.4; }
        }
      `}</style>

      <div className="chart-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 left-1/2 h-[46rem] w-[80rem] -translate-x-1/2" aria-hidden="true">
        <div className="harbor-beam absolute inset-0" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center overflow-hidden select-none" aria-hidden="true">
        <span className="font-num text-[26vw] leading-none font-bold tracking-tighter text-amber-500/[0.05] lg:text-[19rem]">
          {preset.bgText}
        </span>
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {fireworks.map((fw) => (
            <motion.div
              key={fw.id}
              className="absolute"
              style={{ left: `${fw.x}%`, top: `${fw.y}%` }}
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.5, ease: 'easeOut' }}
            >
              <svg width="420" height="420" viewBox="-210 -210 420 420" className="absolute -left-[210px] -top-[210px] h-[420px] w-[420px] overflow-visible">
                <motion.circle
                  r={2}
                  fill="none"
                  stroke={fw.color}
                  strokeWidth={1.5}
                  initial={{ scale: 0, opacity: 0.9 }}
                  animate={{ scale: fw.rays[0].dist * 0.55, opacity: 0 }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                />
                {fw.rays.map((ray, i) => {
                  const rad = (ray.angle * Math.PI) / 180
                  const x2 = Math.cos(rad) * ray.dist
                  const y2 = Math.sin(rad) * ray.dist
                  const x1 = Math.cos(rad) * ray.dist * 0.55
                  const y1 = Math.sin(rad) * ray.dist * 0.55
                  return (
                    <motion.line
                      key={i}
                      x1={0}
                      y1={0}
                      x2={x1}
                      y2={y1}
                      stroke={fw.color}
                      strokeWidth={2}
                      strokeLinecap="round"
                      initial={{ x2: 0, y2: 0, opacity: 1 }}
                      animate={{ x2, y2, x1: x2 * 0.82, y1: y2 * 0.82, opacity: 0 }}
                      transition={{ duration: 2.1 + (i % 4) * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )
                })}
              </svg>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="wharf-wide relative z-10">
        <div className="mx-auto max-w-4xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex border border-wharf-600 bg-wharf-900/90 p-1">
              {(['new-year', 'spring-festival'] as const).map((key) => {
                const active = key === variant
                return (
                  <Link
                    key={key}
                    to={PRESETS[key].path}
                    className={`px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                      active
                        ? 'bg-amber-500 text-wharf-950'
                        : 'text-salt-300 hover:text-amber-300'
                    }`}
                  >
                    {key === 'new-year' ? '元旦跨年 · 1月1日' : '春节守岁 · 2月6日'}
                  </Link>
                )
              })}
            </div>
            {preset.accentNote && (
              <span className="inline-flex items-center gap-1.5 font-num text-xs text-[#e07a5f]">
                <Flame className="size-3.5" />
                {preset.accentNote}
              </span>
            )}
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="border border-wharf-600 bg-wharf-900/90 p-6 shadow-2xl shadow-black/50 backdrop-blur sm:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-dashed border-wharf-500/70 pb-6">
              <div>
                <div className="sign-kicker">{preset.kicker}</div>
                <h1 className="sign-title mt-3 text-4xl leading-tight sm:text-6xl">
                  {arrived ? preset.arrivedTitle : preset.title}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-salt-400">
                  {arrived ? preset.arrivedDesc : preset.desc}
                </p>
              </div>
              <Stamp lines={arrived ? preset.arrivedStamp : preset.stamp} />
            </div>

            {arrived ? (
              <div className="py-10 text-center sm:py-14">
                <div className="font-num text-xs tracking-[0.3em] text-amber-400">HARBOR TIME · BEIJING {beijingClock}</div>
                <p className="sign-title mt-6 text-3xl leading-relaxed text-amber-300 sm:text-5xl">{preset.greeting}</p>
                <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-salt-300 sm:text-base">
                  {preset.arrivedBody}
                </p>
                <div className="mt-8 font-num text-sm text-salt-400 tabular-nums">
                  {preset.hoursUnitLabel} <span className="text-amber-300">{days * 24 + hours}</span> 小时{' '}
                  <span className="text-amber-300">{minutes}</span> 分
                </div>
              </div>
            ) : (
              <div className="mt-8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-salt-500">
                  <span className="font-num tracking-wider">{preset.countdownKicker}</span>
                  <span className="font-num tabular-nums">北京时间 {beijingClock}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {cells.map((cell) => (
                    <div key={cell.label} className="border border-wharf-600 bg-wharf-950/90 px-4 py-6 text-center sm:py-8">
                      <div className="font-num text-5xl font-semibold tracking-tight text-amber-300 tabular-nums sm:text-6xl lg:text-7xl">
                        {cell.value}
                      </div>
                      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-salt-400">
                        <span>{cell.label}</span>
                        <span className="font-num text-[10px] text-salt-500">{cell.en}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8">
                  <ChartScale label={`${preset.progressLabel}已完成 ${yearProgress.toFixed(4)}%`} />
                  <div className="mt-3 h-1.5 w-full overflow-hidden bg-wharf-800">
                    <div className="h-full bg-amber-500 transition-all duration-1000" style={{ width: `${yearProgress}%` }} />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-dashed border-wharf-500/70 pt-6">
              <button
                type="button"
                onClick={launchFirework}
                className="inline-flex items-center gap-2 bg-amber-500 px-4 py-2.5 text-sm font-semibold text-wharf-950 transition-colors hover:bg-amber-400"
              >
                <Sparkles className="size-4" />
                放一束信号烟花
              </button>
              <button
                type="button"
                onClick={copyCountdown}
                className="inline-flex items-center gap-2 border border-wharf-500 px-4 py-2.5 text-sm text-salt-200 transition-colors hover:border-amber-500 hover:text-amber-300"
              >
                {copied ? <Check className="size-4 text-amber-300" /> : <Copy className="size-4" />}
                {copied ? '已复制，甩群里吧' : arrived ? '复制节日贺词' : '复制倒计时文案'}
              </button>
              <div className="ml-auto flex items-center gap-4 text-xs text-salt-400">
                <Link to="/" className="inline-flex items-center gap-1 transition-colors hover:text-amber-300">
                  <Anchor className="size-3.5" />
                  回到夜港
                </Link>
                <Link to="/minecraft" className="inline-flex items-center gap-1 transition-colors hover:text-amber-300">
                  方块世界
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>

          <p className="mt-6 text-center font-num text-xs text-salt-500">
            HARBOR STATION · FUZZSTAR COMMUNITY · 短链接：{preset.shortLink}
          </p>
        </div>
      </div>
    </div>
  )
}

export function NewYear() {
  return <FestivalCountdown variant="new-year" />
}

export function SpringFestival() {
  return <FestivalCountdown variant="spring-festival" />
}
