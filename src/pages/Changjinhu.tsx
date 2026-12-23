import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Flame, Mountain } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

const MEMORIAL_YMD = '2026-12-24'
const CANDLES_KEY = 'fz-memorial-candles'

function getBeijingYmd(ts: number) {
  const d = new Date(ts + (8 * 3600 + new Date(ts).getTimezoneOffset() * 60) * 1000)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

const SNOWFLAKES = Array.from({ length: 44 }, (_, i) => {
  const seed = (i + 1) * 9301 + 49297
  const frac = (n: number) => {
    const x = Math.sin(seed * n) * 43758.5453
    return x - Math.floor(x)
  }
  return {
    left: `${frac(1) * 100}%`,
    size: 1.5 + frac(2) * 3,
    duration: 16 + frac(3) * 20,
    delay: -frac(4) * 30,
    opacity: 0.12 + frac(5) * 0.28,
  }
})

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
    <div className="relative isolate min-h-[calc(100vh-8rem)] overflow-hidden bg-[#0b0f16] py-12 text-salt-200 sm:py-16">
      <style>{`
        @keyframes changjin-snow-fall {
          0% { transform: translate3d(0, -10vh, 0); }
          100% { transform: translate3d(24px, 110vh, 0); }
        }
        .changjin-snowflake {
          animation: changjin-snow-fall linear infinite;
          will-change: transform;
        }
        @keyframes candle-breathe {
          0%, 100% { opacity: 0.7; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.12); }
        }
        .candle-glow {
          animation: candle-breathe 3.6s ease-in-out infinite;
          transform-origin: center;
        }
        @media (prefers-reduced-motion: reduce) {
          .changjin-snowflake, .candle-glow { animation: none; }
        }
      `}</style>

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {SNOWFLAKES.map((flake, i) => (
          <span
            key={i}
            className="changjin-snowflake absolute top-0 rounded-full bg-white"
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
            }}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 text-[#131b27]" aria-hidden="true">
        <Mountain className="h-48 w-full opacity-70 sm:h-64" strokeWidth={0.5} />
      </div>

      <div className="wharf-wide relative z-10">
        <div className="mx-auto max-w-3xl">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-salt-500 transition-colors hover:text-salt-200"
          >
            <ArrowLeft className="size-3.5" />
            返回星绒社区首页
          </Link>

          <motion.section
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mt-6 border border-slate-700/60 bg-[#101622]/90 p-7 shadow-2xl shadow-black/50 sm:p-11"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-700/50 pb-6">
              <div className="font-num text-xs tracking-[0.25em] text-slate-400">
                CHOSIN RESERVOIR · 1950.12.24 — 2026.12.24
              </div>
              <span
                className={`shrink-0 border px-2.5 py-1 text-xs ${
                  isToday
                    ? 'border-red-500/50 bg-red-950/40 text-red-200'
                    : 'border-slate-600/60 text-slate-400'
                }`}
              >
                {isToday ? '今日 · 纪念日' : '纪念日档案'}
              </span>
            </div>

            <div className="py-8 text-center sm:py-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/5">
                <Flame className="candle-glow size-6 text-amber-300" strokeWidth={1.5} />
              </div>

              <p className="mt-6 font-num text-sm tracking-[0.3em] text-amber-200/70">
                {isToday
                  ? `今天是 ${beijingToday.slice(0, 4)} 年 ${Number(beijingToday.slice(5, 7))} 月 ${Number(beijingToday.slice(8, 10))} 日`
                  : '铭记历史 · 缅怀先烈'}
              </p>

              <h1 className="mt-4 text-3xl leading-snug font-bold tracking-wide text-slate-100 sm:text-5xl sm:leading-tight">
                {isToday ? (
                  '今天是长津湖战役胜利76周年纪念日'
                ) : (
                  <>
                    <span className="font-num">2026/12/24</span>是长津湖战役胜利76周年纪念日
                  </>
                )}
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-slate-400 sm:text-base sm:leading-8">
                1950 年 12 月 24 日，长津湖战役胜利结束。中国人民志愿军在冻饿交加、装备悬殊的极端条件下殊死搏斗，拼来了这场胜利。76 年过去，炮火远去，精神永存——我们依旧铭记。
              </p>

              <div className="mt-8 flex items-center justify-center gap-6 font-num text-xs text-slate-500 sm:text-sm">
                <span>1950.12.24 胜利之日</span>
                <span className="h-1 w-1 rounded-full bg-slate-600" />
                <span>76 周年</span>
              </div>
            </div>

            <div className="border-t border-slate-700/50 pt-8 text-center">
              <div className="flex flex-wrap items-end justify-center gap-5">
                {Array.from({ length: displayCandles }, (_, i) => (
                  <div key={candleStartIndex + i} className="flex flex-col items-center gap-2">
                    <Flame className="candle-glow size-4 text-amber-300" fill="rgba(252,211,77,0.25)" />
                    <div className="h-8 w-2.5 rounded-sm bg-gradient-to-b from-slate-200 to-slate-400" />
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={lightCandle}
                  className="border border-amber-500/30 bg-amber-500/5 px-5 py-2 text-xs text-amber-100 transition-colors hover:border-amber-400/60 hover:bg-amber-500/10 sm:text-sm"
                >
                  点亮一盏纪念灯
                </button>
                <span className="text-xs text-slate-500 tabular-nums">
                  {justLit ? '灯已点亮，致敬最可爱的人' : `已点亮 ${candles} 盏`}
                </span>
              </div>
            </div>
          </motion.section>

          <section className="mt-8 border border-slate-700/60 bg-[#101622]/90 p-7 sm:p-10" aria-label="战役纪事">
            <h2 className="text-lg font-semibold tracking-widest text-slate-200">战役纪事</h2>
            <div className="mt-6 space-y-7">
              {TIMELINE.map((item) => (
                <div key={item.date} className="border-l-2 border-red-800/70 pl-5">
                  <div className="font-num text-sm font-semibold text-amber-200/85">{item.date}</div>
                  <h3 className="mt-1 text-base font-semibold text-slate-100">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-400">{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8 border border-slate-700/60 bg-[#101622]/90 p-7 sm:p-10" aria-label="英雄与丰碑">
            <h2 className="text-lg font-semibold tracking-widest text-slate-200">冰雪丰碑</h2>
            <div className="mt-6 space-y-6">
              <blockquote className="border border-slate-700/50 bg-black/20 p-5">
                <p className="text-base leading-8 text-slate-200">
                  “不相信有完不成的任务，不相信有克服不了的困难，不相信有战胜不了的敌人。”
                </p>
                <footer className="mt-3 text-xs leading-6 text-slate-500">
                  —— 杨根思（第 20 军 58 师 172 团 1 营 3 连连长）。他在战斗中率部打退敌人 8 次进攻，抱起炸药包与冲上阵地之敌同归于尽，年仅 28 岁。
                </footer>
              </blockquote>

              <blockquote className="border border-slate-700/50 bg-black/20 p-5">
                <p className="text-base leading-8 text-slate-200">
                  “我爱亲人和祖国，更爱我的荣誉……哪怕是冻死，我也要高傲地耸立在我的阵地上。”
                </p>
                <footer className="mt-3 text-xs leading-6 text-slate-500">
                  —— 战士宋阿毛留在阵地上的绝笔。在零下 40℃ 的极寒中，第 20 军 59 师 177 团 6 连奉命坚守死鹰岭 1519 高地，全连 125 名官兵化作巍然屹立的“冰雕”。
                </footer>
              </blockquote>

              <p className="text-sm leading-7 text-slate-400">
                在新兴里，志愿军第 27 军部队一举捣毁美军“北极熊团”团指挥所，缴获团旗。无数年轻的生命留在了那片冰雪高原，换来了身后的万家灯火。
              </p>
            </div>
          </section>

          <div className="mt-10 text-center">
            <p className="text-base tracking-[0.3em] text-slate-300">铭记历史 · 致敬最可爱的人</p>
            <p className="mt-4 text-xs leading-6 text-slate-600">
              页面史料据新华社、中国军网（81.cn）2026 年纪念长津湖战役胜利 76 周年公开报道整理
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
