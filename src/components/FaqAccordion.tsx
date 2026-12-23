import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Prose } from '@/components/Bits'

export interface FaqItem {
  id: string
  q: string
  html: string
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null)
  const location = useLocation()
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!location.hash) return
    const id = decodeURIComponent(location.hash.slice(1))
    if (items.some((item) => item.id === id)) {
      setOpenId(id)
      const timer = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 120)
      return () => clearTimeout(timer)
    }
  }, [location.hash, items])

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const open = openId === item.id
        return (
          <div
            key={item.id}
            id={item.id}
            className={`ticket scroll-mt-24 transition-colors ${open ? 'border-amber-500/50' : ''}`}
          >
            <h3>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`faq-panel-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
              >
                <span className={`text-base font-medium ${open ? 'text-amber-300' : 'text-salt-50'}`}>
                  {item.q}
                </span>
                <ChevronDown
                  className={`size-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180 text-amber-300' : 'text-salt-500'}`}
                />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  id={`faq-panel-${item.id}`}
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-wharf-600 px-5 pb-5 pt-4 sm:px-6">
                    <Prose html={item.html} className="text-sm" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
