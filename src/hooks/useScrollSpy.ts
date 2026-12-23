import { useEffect, useRef, useState } from 'react'

export function useScrollSpy(ids: string[], resetKey?: string) {
  const [activeId, setActiveId] = useState<string | undefined>(ids[0])
  const lockUntil = useRef(0)
  const key = ids.join('|')

  useEffect(() => {
    setActiveId(ids[0])
    if (ids.length === 0) return

    let raf = 0
    const update = () => {
      raf = 0
      if (performance.now() < lockUntil.current) return
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        setActiveId(ids[ids.length - 1])
        return
      }
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 140) current = id
      }
      setActiveId(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, resetKey])

  const select = (id: string) => {
    setActiveId(id)
    lockUntil.current = performance.now() + 700
  }

  return { activeId, select }
}
