import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Stamp } from '@/components/ChartDecor'
import { eggs } from '@/content'
import { useDialogA11y } from '@/hooks/useDialogA11y'

const STORAGE_KEY = 'fz-splash-seen'
const HOLD_MS = 900
const IDLE_AUTO_CLOSE_MS = 12000

function shouldPlayInitial(forceReplay: boolean) {
  try {
    if (forceReplay) return true
    return sessionStorage.getItem(STORAGE_KEY) !== '1'
  } catch {
    return true
  }
}

export function SplashScreen() {
  const reducedMotion = useReducedMotion()
  const location = useLocation()
  const [forceReplay] = useState(() => new URLSearchParams(window.location.search).get('splash') === '1')
  const [open, setOpen] = useState(() => shouldPlayInitial(forceReplay) && !reducedMotion)

  const close = useCallback(() => {
    setOpen(false)
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // 隐私模式下 sessionStorage 不可写时静默跳过
    }
  }, [])

  useEffect(() => {
    if (!forceReplay) return
    const params = new URLSearchParams(window.location.search)
    params.delete('splash')
    const query = params.toString()
    const next = `${location.pathname}${query ? `?${query}` : ''}${location.hash}`
    window.history.replaceState(window.history.state, '', next)
  }, [forceReplay, location.pathname, location.hash])

  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogA11y(open, dialogRef, close, { initialFocus: () => dialogRef.current })

  // 长按核验：按住任意处约 1 秒完成身份核验，进度实时填充，松手即回退
  const [holdProgress, setHoldProgress] = useState(0)
  const [granted, setGranted] = useState(false)
  const [captain, setCaptain] = useState(false)
  const holdRaf = useRef<number | null>(null)
  const holdStart = useRef(0)
  const captainTimer = useRef<number | null>(null)

  const stopHold = useCallback(() => {
    if (holdRaf.current !== null) cancelAnimationFrame(holdRaf.current)
    holdRaf.current = null
    setHoldProgress(0)
  }, [])

  const startHold = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (granted) return
      holdStart.current = performance.now()
      const tick = () => {
        const p = Math.min(1, (performance.now() - holdStart.current) / HOLD_MS)
        setHoldProgress(p)
        if (p >= 1) {
          stopHold()
          setGranted(true)
          return
        }
        holdRaf.current = requestAnimationFrame(tick)
      }
      holdRaf.current = requestAnimationFrame(tick)
    },
    [close, granted, stopHold],
  )

  const releaseHold = useCallback(() => {
    if (captainTimer.current !== null) {
      clearTimeout(captainTimer.current)
      captainTimer.current = null
    }
    stopHold()
    if (granted) close()
  }, [granted, close, stopHold])

  // 彩蛋：核验完成后不松手，再撑 2.5 秒——船长印章（门保持开着等你）。
  // 不在触发时检查按住状态：弹窗淡出移除时浏览器会补发 pointerleave，会把状态误伤成「已松手」。
  useEffect(() => {
    if (!granted) return
    if (!eggs.captain) {
      const timer = setTimeout(close, 650)
      return () => clearTimeout(timer)
    }
    captainTimer.current = window.setTimeout(() => {
      setCaptain(true)
      window.dispatchEvent(new CustomEvent('fz-egg', { detail: eggs.captain }))
    }, 2500)
    return () => {
      if (captainTimer.current !== null) clearTimeout(captainTimer.current)
    }
  }, [granted, close])

  useEffect(() => {
    if (!captain) return
    const timer = setTimeout(close, 2200)
    return () => clearTimeout(timer)
  }, [captain, close])

  useEffect(() => {
    if (!open) return
    return () => {
      if (holdRaf.current !== null) cancelAnimationFrame(holdRaf.current)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    // 兜底：没有任何交互时也不会把访客永远留在门口
    const timer = setTimeout(close, IDLE_AUTO_CLOSE_MS)
    return () => clearTimeout(timer)
  }, [open, close])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="欢迎进入暖绒星港"
          onPointerDown={startHold}
          onPointerUp={releaseHold}
          onPointerLeave={releaseHold}
          onPointerCancel={releaseHold}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center overflow-hidden bg-[#120e0b] select-none"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] } }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(223,154,92,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(223,154,92,0.06) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20"
            initial={{ rotate: -25, scale: 0.92 }}
            animate={{ rotate: 20, scale: 1 }}
            transition={{ duration: 3.4, ease: 'easeOut' }}
          >
            <svg width="560" height="560" viewBox="0 0 200 200" fill="none" stroke="#df9a5c" strokeWidth="0.45">
              <circle cx="100" cy="100" r="94" />
              <circle cx="100" cy="100" r="78" strokeDasharray="1 4" />
              <circle cx="100" cy="100" r="46" />
              <path d="M100 0v200M0 100h200M29 29l142 142M171 29L29 171" strokeOpacity="0.5" />
              <path d="M100 24 112 88 176 100 112 112 100 176 88 112 24 100 88 88Z" fill="rgba(223,154,92,0.08)" />
            </svg>
          </motion.div>

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-[-40%] left-0 h-[180%] w-[55vw] bg-gradient-to-r from-transparent via-amber-400/10 to-amber-200/20 blur-2xl"
            initial={{ x: '-70vw', rotate: 18, opacity: 0 }}
            animate={{ x: '115vw', opacity: [0, 1, 1, 0] }}
            transition={{ duration: 2.3, ease: 'easeInOut', times: [0, 0.2, 0.8, 1] }}
          />

          <div className="pointer-events-none absolute top-5 right-6 font-num text-[11px] tracking-widest text-salt-500">
            SKIP / ESC
          </div>

          <motion.div
            className="ticket relative w-[86vw] max-w-md px-7 py-8 shadow-2xl shadow-black/60 sm:px-10 sm:py-10"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-dashed border-wharf-500 pb-3 font-num text-[10px] tracking-widest text-salt-500">
              <span>HARBOR ENTRY PASS</span>
              <span className="text-amber-400">BERTH 00</span>
            </div>

            <div className="mt-6 flex items-center justify-between border border-dashed border-wharf-500 bg-wharf-900 px-3 py-2 font-num text-[11px] tracking-wider">
              {granted ? (
                <span className="text-emerald-400">✓ ACCESS GRANTED · 入港许可</span>
              ) : (
                <span className="text-amber-400">
                  <span className="mr-1.5 inline-block animate-pulse">●</span>
                  {holdProgress > 0 ? `VERIFYING… ${Math.round(holdProgress * 100)}%` : 'STANDBY · 待核验'}
                </span>
              )}
              <span className="text-salt-500">核验通道 00</span>
            </div>

            <div className="mt-8 mb-3 font-num text-xs tracking-[0.28em] text-amber-400">FUZZSTAR · 暖绒星港</div>
            <h2 className="sign-title flex text-5xl tracking-[0.06em] sm:text-6xl" aria-label="夜港迎客">
              {['夜', '港', '迎', '客'].map((char, i) => (
                <motion.span
                  key={char}
                  className="inline-block"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22 + i * 0.1, duration: 0.45, ease: 'easeOut' }}
                >
                  {char}
                </motion.span>
              ))}
            </h2>
            <motion.p
              className="mt-5 text-sm leading-relaxed text-salt-300"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.5 }}
            >
              灯已点亮，船已靠岸。欢迎回到星绒社区。
            </motion.p>

            <div className="mt-9 flex items-center gap-3">
              <div className="h-px flex-1 overflow-hidden bg-wharf-600">
                <div
                  className={`h-full transition-[width] duration-75 ${granted ? 'w-full bg-emerald-400' : 'bg-amber-400'}`}
                  style={granted ? undefined : { width: `${holdProgress * 100}%` }}
                />
              </div>
              <span className="font-num text-[10px] tracking-widest text-salt-500">
                {granted ? 'CLEARED' : holdProgress > 0 ? 'HOLDING…' : 'HOLD TO LAND'}
              </span>
            </div>

            <motion.div
              className="pointer-events-none absolute -right-4 -bottom-5 rotate-[-12deg] sm:-right-7"
              initial={{ scale: 2.1, opacity: 0, rotate: -28 }}
              animate={{ scale: 1, opacity: 1, rotate: -12 }}
              transition={{ delay: 1.0, type: 'spring', stiffness: 380, damping: 19 }}
            >
              <Stamp lines={captain ? ['FUZZSTAR', 'CAPTAIN', '船长入港'] : ['FUZZSTAR', 'CLEARED', '入港许可']} />
            </motion.div>
          </motion.div>

          <motion.p
            className="pointer-events-none absolute bottom-7 text-xs text-salt-500"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
          >
            按住任意处完成身份核验 · 或按 ESC 跳过
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
