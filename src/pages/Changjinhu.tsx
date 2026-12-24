import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Flame, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

const MEMORIAL_YMD = '2026-12-24'
const CANDLES_KEY = 'fz-memorial-candles'
const SLIDE_MS = 8000

interface Slide {
  src: string
  caption: string
  credit: string
  position?: string
}

const SLIDES: Slide[] = [
  {
    src: '/images/changjinhu/lake.webp',
    caption: '长津湖远眺 · 群山环抱中的冰湖',
    credit: 'USMC Archives (Oliver P. Smith Collection) · CC BY 2.0',
    position: 'center 20%',
  },
  {
    src: '/images/changjinhu/snow-column.webp',
    caption: '1950 年 12 月 · 长津湖山区冰雪道路上的行军纵队',
    credit: 'USMC Archives (Oliver P. Smith Collection) · CC BY 2.0',
  },
  {
    src: '/images/changjinhu/pva-cotton.webp',
    caption: '长津湖战役中 · 身着棉服的志愿军战士',
    credit: 'Charles R. Smith / USMC · 美国国家档案馆 · Public domain',
  },
  {
    src: '/images/changjinhu/snow-armor.webp',
    caption: '阴云低垂的长津湖雪野（1950 年 12 月）',
    credit: 'Cpl. Peter McDonald, USMC · Public domain',
  },
  {
    src: '/images/changjinhu/bitter-cold.webp',
    caption: '极寒风雪中的士兵 · 档案原题名《BITTER COLD, BITTER FIGHT》',
    credit: '美国国家档案馆 NARA 542210 · Public domain',
    position: 'center 30%',
  },
]

const TIMELINE = [
  {
    date: '1950.11.27',
    title: '长津湖战役打响',
    body: '以美国为首的“联合国军”进犯长津湖地区，中国人民志愿军第 9 兵团紧急入朝，在东线发起猛烈反击，完成对长津湖地区美军的分割包围。',
  },
  {
    date: '零下 40℃',
    title: '冰雪里的殊死坚守',
    body: '朝鲜遭遇极寒，气温低至零下 40℃。由于战况紧急，许多战士来不及换发全套寒区服装，穿着单衣、踏着胶鞋走进冰雪，在粮弹缺乏、饥寒交加的条件下坚持战斗。',
  },
  {
    date: '1950.12.24',
    title: '战役胜利结束',
    body: '兴南港敌军全部撤离，抗美援朝第二次战役东线长津湖作战胜利结束，彻底粉碎了“在圣诞节前结束朝鲜战争”的妄想。这一天，后来成为长津湖战役胜利纪念日。',
  },
]

function getBeijingYmd(ts: number) {
  const d = new Date(ts + (8 * 3600 + new Date(ts).getTimezoneOffset() * 60) * 1000)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function pad(n: number) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0')
}

function CinemaHero({ isToday, todayLabel }: { isToday: boolean; todayLabel: string }) {
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(!reduced)
  const [progress, setProgress] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (reduced) setPlaying(false)
  }, [reduced])

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => {
      setNow(Date.now())
      setProgress((p) => {
        const next = p + 100 / SLIDE_MS
        if (next >= 1) {
          setIndex((i) => (i + 1) % SLIDES.length)
          return 0
        }
        return next
      })
    }, 100)
    return () => clearInterval(timer)
  }, [playing])

  const go = (delta: number) => {
    setIndex((i) => (i + delta + SLIDES.length) % SLIDES.length)
    setProgress(0)
    setNow(Date.now())
  }

  const totalSeconds = Math.floor((now / 1000) % 86400)
  const timecode = `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}:${pad((now % 1000) / 40)}`
  const slide = SLIDES[index]

  return (
    <section className="relative min-h-[calc(100svh-4rem)] w-full overflow-hidden bg-black">
      <style>{`
        .cj-grain {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E");
        }
        .cj-sprocket {
          background-color: #050608;
          background-image: repeating-linear-gradient(90deg, transparent 0 16px, rgba(148,163,184,0.22) 16px 28px, transparent 28px 44px);
          background-size: 44px 12px;
          background-position: center;
          background-repeat: repeat-x;
        }
      `}</style>

      <div className="absolute inset-0">
        <AnimatePresence mode="sync">
          <motion.div
            key={slide.src}
            className="absolute inset-0 overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.1 : 1.4, ease: 'easeInOut' }}
          >
            <motion.img
              src={slide.src}
              alt={slide.caption}
              className="h-full w-full object-cover grayscale contrast-125 brightness-[0.62]"
              style={{ objectPosition: slide.position || 'center center' }}
              initial={reduced ? false : { scale: 1.02, x: 0, y: 0 }}
              animate={playing && !reduced ? { scale: 1.14, x: -16, y: -10 } : { scale: 1.04 }}
              transition={{ duration: playing && !reduced ? SLIDE_MS / 1000 + 2 : 0.8, ease: 'linear' }}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/55" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.72)_100%)]" aria-hidden="true" />
      <div className="cj-grain pointer-events-none absolute inset-0 opacity-15 mix-blend-overlay" aria-hidden="true" />

      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-white/10 bg-black/80 px-4 py-3 font-num text-[10px] tracking-[0.24em] text-slate-400 sm:px-8 sm:text-xs">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-slate-300 transition-colors hover:text-white">
              ← 返回夜港
            </Link>
            <span className="hidden text-slate-600 sm:inline">/</span>
            <span className="hidden sm:inline">CHOSIN RESERVOIR · ARCHIVE FILM</span>
          </div>
          <div className="flex items-center gap-4 tabular-nums">
            <span className="hidden md:inline">B&amp;W · 1950</span>
            <span className="text-slate-300">TC {timecode}</span>
          </div>
        </div>

        <div className="flex flex-1 items-end px-5 pb-6 sm:items-center sm:px-12 sm:pb-16 lg:px-20">
          <div className="mx-auto w-full max-w-5xl">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
            >
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span
                  className={`border px-2.5 py-1 tracking-widest ${
                    isToday
                      ? 'border-red-400/60 bg-red-950/60 text-red-200'
                      : 'border-white/20 bg-black/50 text-slate-300'
                  }`}
                >
                  {isToday ? '今日 · 纪念日' : '纪念日档案'}
                </span>
                <span className="font-num tracking-[0.2em] text-slate-300">{isToday ? todayLabel : '1950.12.24 — 2026.12.24'}</span>
              </div>

              <h1 className="mt-5 max-w-4xl text-3xl leading-[1.25] font-bold tracking-wide text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] sm:text-5xl lg:text-6xl lg:leading-[1.18]">
                {isToday ? (
                  '今天是长津湖战役胜利76周年纪念日'
                ) : (
                  <>
                    <span className="font-num whitespace-nowrap">2026/12/24</span>是长津湖战役胜利76周年纪念日
                  </>
                )}
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 drop-shadow sm:text-base sm:leading-8">
                1950 年 12 月 24 日，长津湖战役胜利结束。中国人民志愿军在冻饿交加、装备悬殊的极端条件下殊死搏斗，拼来了这场胜利。76 年过去，炮火远去，精神永存。
              </p>
            </motion.div>
          </div>
        </div>

        <div className="bg-gradient-to-t from-black via-black/85 to-transparent px-4 pt-4 pb-5 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="flex items-end justify-between gap-4 text-xs text-slate-300">
              <AnimatePresence mode="wait">
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.3 }}
                  className="min-w-0"
                >
                  <div className="truncate text-slate-100 sm:text-sm">{slide.caption}</div>
                  <div className="mt-1 truncate font-num text-[10px] text-slate-500">图：{slide.credit}</div>
                </motion.div>
              </AnimatePresence>
              <a href="#story" className="hidden shrink-0 text-xs tracking-widest text-slate-300 transition-colors hover:text-white sm:inline">
                向下观看战役纪实 ↓
              </a>
            </div>

            <div className="mt-4 flex gap-2" role="tablist" aria-label="影像分段">
              {SLIDES.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`播放第 ${i + 1} 段：${s.caption}`}
                  onClick={() => {
                    setIndex(i)
                    setProgress(0)
                  }}
                  className="group h-4 flex-1 cursor-pointer py-1.5"
                >
                  <div className="h-[3px] w-full overflow-hidden bg-white/20">
                    <div
                      className="h-full bg-amber-300 transition-[width] duration-100 ease-linear"
                      style={{ width: i < index ? '100%' : i === index ? `${progress * 100}%` : '0%' }}
                    />
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between font-num text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? '暂停轮播' : '播放轮播'}
                  className="flex size-9 items-center justify-center border border-white/20 text-slate-200 transition-colors hover:border-amber-300/60 hover:text-amber-200"
                >
                  {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="上一张"
                  className="flex size-9 items-center justify-center border border-white/20 text-slate-200 transition-colors hover:border-amber-300/60 hover:text-amber-200"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="下一张"
                  className="flex size-9 items-center justify-center border border-white/20 text-slate-200 transition-colors hover:border-amber-300/60 hover:text-amber-200"
                >
                  <ChevronRight className="size-4" />
                </button>
                <span className="ml-2 tabular-nums">
                  {pad(index + 1)} / {pad(SLIDES.length)}
                </span>
              </div>
              <span className="hidden tracking-[0.25em] sm:inline">CHOSIN · 1950.12.24 · 76TH ANNIVERSARY</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FilmFrame({ src, alt, caption, credit, aspect = 'aspect-video' }: { src: string; alt: string; caption: string; credit: string; aspect?: string }) {
  return (
    <figure className="border border-white/10 bg-[#050608]">
      <div className="cj-sprocket h-4" aria-hidden="true" />
      <div className={`relative overflow-hidden ${aspect}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover grayscale contrast-125 brightness-90 transition-transform duration-1000 ease-out hover:scale-105"
        />
      </div>
      <div className="cj-sprocket h-4" aria-hidden="true" />
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-xs">
        <span className="text-slate-300">{caption}</span>
        <span className="font-num text-[10px] text-slate-500">{credit}</span>
      </figcaption>
    </figure>
  )
}

export function Changjinhu() {
  const reduced = useReducedMotion()
  const [now, setNow] = useState(() => Date.now())
  const [candles, setCandles] = useState(() => {
    try {
      return Math.max(1, Number(localStorage.getItem(CANDLES_KEY)) || 1)
    } catch {
      return 1
    }
  })
  const [justLit, setJustLit] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const beijingToday = getBeijingYmd(now)
  const isToday = beijingToday === MEMORIAL_YMD
  const todayLabel = `今天是 ${beijingToday.slice(0, 4)} 年 ${Number(beijingToday.slice(5, 7))} 月 ${Number(beijingToday.slice(8, 10))} 日`

  const lightCandle = () => {
    const next = candles + 1
    setCandles(next)
    setJustLit(true)
    try {
      localStorage.setItem(CANDLES_KEY, String(next))
    } catch {
      // 本地存储不可用时仅保留当次点亮状态
    }
    setTimeout(() => setJustLit(false), 2600)
  }

  const displayCandles = Math.min(candles, 9)
  const candleStartIndex = candles > 9 ? candles - displayCandles + 1 : 1

  return (
    <div className="bg-[#07090d] text-slate-200">
      <CinemaHero isToday={isToday} todayLabel={todayLabel} />

      <div className="mx-auto max-w-5xl space-y-20 px-5 py-16 sm:px-8 sm:py-24">
        <section id="story" className="scroll-mt-24" aria-label="战役纪事">
          <div className="flex items-center gap-4 font-num text-xs tracking-[0.3em] text-amber-200/70">
            <span className="h-px w-10 bg-amber-200/40" />
            战役纪事 · CHAPTERS
          </div>

          <div className="mt-10 space-y-14">
            {TIMELINE.map((item, i) => (
              <motion.article
                key={item.date}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6 }}
                className="grid items-center gap-8 md:grid-cols-12"
              >
                <div className={`md:col-span-5 ${i % 2 === 1 ? 'md:order-2' : ''}`}>
                  <div className="font-num text-5xl font-bold text-white/15">{`0${i + 1}`}</div>
                  <div className="mt-3 font-num text-lg text-amber-200/85">{item.date}</div>
                  <h2 className="mt-2 text-2xl font-bold text-slate-100">{item.title}</h2>
                  <p className="mt-4 text-sm leading-8 text-slate-400">{item.body}</p>
                </div>
                <div className={`md:col-span-7 ${i % 2 === 1 ? 'md:order-1' : ''}`}>
                  {i === 0 && (
                    <FilmFrame
                      src="/images/changjinhu/snow-armor.webp"
                      alt="阴云下的长津湖雪野"
                      caption="雪野、装甲与低垂阴云 · 长津湖地区战地影像"
                      credit="USMC · Public domain"
                    />
                  )}
                  {i === 1 && (
                    <FilmFrame
                      src="/images/changjinhu/bitter-cold.webp"
                      alt="极寒风雪中的士兵"
                      caption="风雪中的身影 · 《BITTER COLD, BITTER FIGHT》档案帧"
                      credit="NARA 542210 · Public domain"
                      aspect="aspect-[4/3]"
                    />
                  )}
                  {i === 2 && (
                    <FilmFrame
                      src="/images/changjinhu/snow-column.webp"
                      alt="长津湖山区冰雪道路上的行军纵队"
                      caption="1950 年 12 月 · 冰雪山路上的纵队"
                      credit="USMC Archives · CC BY 2.0"
                    />
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section aria-label="长津湖前线的志愿军" className="border-t border-white/10 pt-14">
          <div className="grid items-center gap-10 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="inline-block border border-white/15 bg-[#0b0f16] p-4">
                <img
                  src="/images/changjinhu/song-shilun.webp"
                  alt="中国人民志愿军第 9 兵团司令员宋时轮（左）在长津湖前线雪林中"
                  loading="lazy"
                  width={500}
                  height={370}
                  className="mx-auto w-full max-w-[440px] object-contain grayscale contrast-110"
                />
                <p className="mt-3 text-xs leading-5 text-slate-300">
                  志愿军第 9 兵团司令员宋时轮（左）在长津湖前线
                </p>
                <p className="mt-1 font-num text-[10px] text-slate-500">志愿军战地资料照片 · Public domain</p>
              </div>
            </div>
            <div className="md:col-span-6">
              <div className="font-num text-xs tracking-[0.3em] text-slate-500">FRONTLINE</div>
              <h2 className="mt-3 text-2xl font-bold text-slate-100">冰雪高原上的身影</h2>
              <p className="mt-4 text-sm leading-8 text-slate-400">
                长津湖位于朝鲜北部盖马高原，湖泊海拔一千余米，冬季风雪交加。1950 年 11 月，志愿军第 9 兵团在极端艰苦的条件下紧急入朝参战。下图为战役中身着棉服的志愿军战士实拍。
              </p>
              <div className="mt-6">
                <FilmFrame
                  src="/images/changjinhu/pva-cotton.webp"
                  alt="身着棉服的志愿军战士"
                  caption="身着棉服的志愿军战士"
                  credit="USMC · NARA · Public domain"
                  aspect="aspect-[4/3]"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      <section
        className="relative overflow-hidden border-y border-white/10 bg-black py-20 sm:py-28"
        aria-label="冰雪丰碑"
      >
        <img
          src="/images/changjinhu/lake.webp"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover grayscale contrast-125 brightness-[0.2]"
        />
        <div className="cj-grain pointer-events-none absolute inset-0 opacity-10" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl space-y-14 px-6">
          <div className="text-center font-num text-xs tracking-[0.35em] text-slate-400">冰雪丰碑 · IN MEMORY</div>

          <blockquote className="text-center">
            <p className="text-xl leading-relaxed font-semibold text-white sm:text-3xl sm:leading-relaxed">
              “不相信有完不成的任务，<br className="hidden sm:inline" />
              不相信有克服不了的困难，<br className="hidden sm:inline" />
              不相信有战胜不了的敌人。”
            </p>
            <footer className="mx-auto mt-6 max-w-xl text-xs leading-6 text-slate-400 sm:text-sm">
              —— 杨根思（第 20 军 58 师 172 团 1 营 3 连连长）。他在战斗中率部打退敌人 8 次进攻，抱起炸药包与冲上阵地之敌同归于尽，年仅 28 岁。
            </footer>
          </blockquote>

          <div className="mx-auto h-px w-24 bg-white/15" />

          <blockquote className="text-center">
            <p className="text-lg leading-relaxed font-semibold text-white sm:text-2xl sm:leading-relaxed">
              “我爱亲人和祖国，更爱我的荣誉……<br className="hidden sm:inline" />
              哪怕是冻死，我也要高傲地耸立在我的阵地上。”
            </p>
            <footer className="mx-auto mt-6 max-w-xl text-xs leading-6 text-slate-400 sm:text-sm">
              —— 战士宋阿毛留在阵地上的绝笔。在零下 40℃ 的极寒中，第 20 军 59 师 177 团 6 连奉命坚守死鹰岭 1519 高地，全连 125 名官兵化作巍然屹立的“冰雕”。
            </footer>
          </blockquote>

          <p className="text-center text-sm leading-8 text-slate-400">
            在新兴里，志愿军第 27 军部队一举捣毁美军“北极熊团”团指挥所，缴获团旗。<br />
            无数年轻的生命留在了那片冰雪高原，换来了身后的万家灯火。
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-20 text-center">
        <div className="flex flex-wrap items-end justify-center gap-5">
          {Array.from({ length: displayCandles }, (_, i) => (
            <div key={candleStartIndex + i} className="flex flex-col items-center gap-2">
              <Flame className="size-4 animate-pulse text-amber-300" fill="rgba(252,211,77,0.25)" />
              <div className="h-9 w-2.5 rounded-sm bg-gradient-to-b from-slate-200 to-slate-400" />
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={lightCandle}
            className="border border-amber-500/30 bg-amber-500/5 px-5 py-2.5 text-xs text-amber-100 transition-colors hover:border-amber-400/60 hover:bg-amber-500/10 sm:text-sm"
          >
            点亮一盏纪念灯
          </button>
          <span className="text-xs text-slate-500 tabular-nums">
            {justLit ? '灯已点亮，致敬最可爱的人' : `已点亮 ${candles} 盏`}
          </span>
        </div>

        <p className="mt-14 text-lg tracking-[0.35em] text-slate-200">铭记历史 · 致敬最可爱的人</p>

        <div className="mt-8 space-y-2 text-left text-[11px] leading-6 text-slate-500">
          <p>页面文字史料：据新华社、中国军网（81.cn）2026 年纪念长津湖战役胜利 76 周年公开报道整理。</p>
          <p>影像来源与授权：图片来自 Wikimedia Commons 馆藏档案影像（美国国家档案馆 NARA、美国海军陆战队档案馆 USMC Archives 及志愿军历史资料照片），授权为 Public domain 或 CC BY 2.0；部分画面为当年美军战地记者拍摄的战场环境影像，图注已如实标注。</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <a
              href="https://commons.wikimedia.org/wiki/File:Song_Shilun_in_Chosin_Reservoir.jpg"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-slate-700 underline-offset-4 hover:text-slate-300"
            >
              宋时轮前线照原图与授权 →
            </a>
            <a
              href="https://commons.wikimedia.org/wiki/File:Observation_Post,_Chosin_Reservoir,_1950_(15308465704).jpg"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-slate-700 underline-offset-4 hover:text-slate-300"
            >
              长津湖远眺原图与授权（CC BY 2.0）→
            </a>
          </p>
        </div>
      </section>
    </div>
  )
}
