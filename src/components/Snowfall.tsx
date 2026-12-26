import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Snowflake } from 'lucide-react'
import { eggs } from '@/content'

// 限时冬季雪：北京时间每年 12 月 1 日至次年 2 月最后一天默认开启。
// 用户可通过左下角按钮手动覆盖：localStorage `fz-snowfall` = 'on' | 'off'。
// 手动开启四季有效；手动关闭优先级最高。prefers-reduced-motion 用户始终不下雪。
// 纯 CSS transform 动画，无第三方依赖。
const PREF_KEY = 'fz-snowfall'

function inSnowSeason(): boolean {
  try {
    const month = Number(
      new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', month: 'numeric' }).format(new Date()),
    )
    return month === 12 || month === 1 || month === 2
  } catch {
    const m = new Date().getMonth() + 1
    return m === 12 || m <= 2
  }
}

function readPref(): 'on' | 'off' | null {
  try {
    const v = localStorage.getItem(PREF_KEY)
    return v === 'on' || v === 'off' ? v : null
  } catch {
    return null
  }
}

interface Flake {
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
  sway: string
  blur: number
}

export function Snowfall() {
  const [season, setSeason] = useState(false)
  const [pref, setPref] = useState<'on' | 'off' | null>(null)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    setSeason(inSnowSeason())
    setPref(readPref())
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setReduced(true)
  }, [])

  const snowOn = pref === 'off' ? false : pref === 'on' ? !reduced : season && !reduced
  const buttonVisible = season || pref !== null

  // 彩蛋：长按雪花按钮约 1.5 秒 → 暴雪 12 秒（粒子翻倍）
  const [burst, setBurst] = useState(false)
  const burstTimer = useRef<number | null>(null)
  const pressTimer = useRef<number | null>(null)
  const suppressClick = useRef(false)

  const endPress = useCallback(() => {
    if (pressTimer.current !== null) {
      clearTimeout(pressTimer.current)
      pressTimer.current = null
    }
  }, [])

  const startPress = useCallback(() => {
    if (!snowOn || !eggs.burst) return
    pressTimer.current = window.setTimeout(() => {
      suppressClick.current = true
      setBurst(true)
      window.dispatchEvent(new CustomEvent('fz-egg', { detail: eggs.burst }))
      burstTimer.current = window.setTimeout(() => setBurst(false), 12000)
    }, 1500)
  }, [snowOn])

  useEffect(() => {
    return () => {
      if (pressTimer.current !== null) clearTimeout(pressTimer.current)
      if (burstTimer.current !== null) clearTimeout(burstTimer.current)
    }
  }, [])

  const toggle = () => {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    const next = snowOn ? 'off' : 'on'
    try {
      localStorage.setItem(PREF_KEY, next)
    } catch {
      // 隐私模式下 localStorage 不可写时静默跳过，仅本次会话生效
    }
    setPref(next)
  }

  const flakes = useMemo<Flake[]>(() => {
    if (!snowOn) return []
    const count = Math.round((window.innerWidth < 640 ? 28 : 48) * (burst ? 2.2 : 1))
    return Array.from({ length: count }, (_, i) => ({
      left: (i * 100) / count + Math.random() * (100 / count),
      size: 2 + Math.random() * 3.5,
      duration: 9 + Math.random() * 11,
      delay: -Math.random() * 20,
      opacity: 0.25 + Math.random() * 0.5,
      sway: (Math.random() * 12 - 6).toFixed(1),
      blur: Math.random() < 0.35 ? 1 : 0,
    }))
  }, [snowOn, burst])

  return (
    <>
      {flakes.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[30] overflow-hidden">
          <style>{`
            @keyframes fz-snow-fall {
              0% { transform: translate3d(0, -3vh, 0); }
              50% { transform: translate3d(var(--sway), 50vh, 0); }
              100% { transform: translate3d(0, 104vh, 0); }
            }
            .fz-snowflake {
              position: absolute;
              top: 0;
              border-radius: 9999px;
              background: var(--snow-color, #f6f0e4);
              will-change: transform;
              animation: fz-snow-fall linear infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .fz-snowflake { display: none; }
            }
          `}</style>
          {flakes.map((f, i) => (
            <span
              key={i}
              className="fz-snowflake"
              style={{
                left: `${f.left}%`,
                width: f.size,
                height: f.size,
                opacity: f.opacity,
                filter: f.blur ? 'blur(1px)' : undefined,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ['--sway' as string]: `${f.sway}vw`,
              }}
            />
          ))}
        </div>
      )}

      {buttonVisible && (
        <button
          type="button"
          onClick={toggle}
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          onPointerCancel={endPress}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={snowOn ? '关闭飘雪' : '开启飘雪'}
          title={snowOn ? '雪停了' : '再下一场雪'}
          className="fixed bottom-5 left-4 z-[30] inline-flex size-9 items-center justify-center rounded-none border border-wharf-500 bg-wharf-950/90 text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
        >
          <Snowflake className={`size-4 ${burst ? 'animate-pulse' : ''} ${snowOn ? 'text-amber-300' : ''}`} />
        </button>
      )}
    </>
  )
}
