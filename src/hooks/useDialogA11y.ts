import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

interface DialogA11yOptions {
  lockScroll?: boolean
  initialFocus?: () => HTMLElement | null
  closeOnEscape?: boolean
}

export function useDialogA11y(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  options: DialogA11yOptions = {},
) {
  const onCloseRef = useRef(onClose)
  const optionsRef = useRef(options)
  onCloseRef.current = onClose
  optionsRef.current = options

  useEffect(() => {
    if (!active) return

    const prevActive = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    if (optionsRef.current.lockScroll !== false) {
      document.body.style.overflow = 'hidden'
    }

    const timer = window.setTimeout(() => {
      const target = optionsRef.current.initialFocus?.() || containerRef.current
      target?.focus({ preventScroll: true })
    }, 30)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (optionsRef.current.closeOnEscape === false) return
        e.preventDefault()
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return

      const root = containerRef.current
      if (!root) return
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0 && el.getAttribute('aria-hidden') !== 'true',
      )
      if (focusables.length === 0) {
        e.preventDefault()
        root.focus({ preventScroll: true })
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const current = document.activeElement as HTMLElement | null
      if (e.shiftKey && (current === first || !root.contains(current))) {
        e.preventDefault()
        last.focus({ preventScroll: true })
      } else if (!e.shiftKey && (current === last || !root.contains(current))) {
        e.preventDefault()
        first.focus({ preventScroll: true })
      }
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown, true)
      if (optionsRef.current.lockScroll !== false) {
        document.body.style.overflow = prevOverflow
      }
      if (prevActive && prevActive.isConnected) {
        prevActive.focus({ preventScroll: true })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, containerRef])
}
