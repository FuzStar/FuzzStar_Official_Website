import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

export function BackToTop() {
  const [visible, setVisible] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        setVisible(window.scrollY > 560)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const toTop = () => {
    const root = document.documentElement
    const prev = root.style.scrollBehavior
    root.style.scrollBehavior = reduced ? 'auto' : 'smooth'
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => {
      root.style.scrollBehavior = prev
    })
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={toTop}
          aria-label="回到顶部"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.16 }}
          style={{ position: 'fixed' }}
          className="fixed right-4 bottom-5 z-30 flex items-center gap-1.5 rounded-sm border border-wharf-500 bg-wharf-950/95 px-3 py-2 text-xs text-salt-300 shadow-lg shadow-black/50 backdrop-blur transition-colors hover:border-amber-500 hover:text-amber-300 sm:right-6 sm:bottom-6"
        >
          <ArrowUp className="size-3.5" />
          <span className="hidden sm:inline">回到顶部</span>
          <span className="font-num text-[10px] tracking-wider text-salt-500">TOP</span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
