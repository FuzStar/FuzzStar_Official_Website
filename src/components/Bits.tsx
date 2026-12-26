import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronLeft, ChevronRight, Copy, Link2, X } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { useDialogA11y } from '@/hooks/useDialogA11y'

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label || `复制 ${value}`}
      className="inline-flex items-center gap-1.5 rounded-md border border-wharf-500 px-2.5 py-1 font-mono text-xs text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span>{copied ? '已复制' : label || value}</span>
    </button>
  )
}

export function ShareLinkButton({ label = '复制链接', url }: { label?: string; url?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url || window.location.href)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          setCopied(false)
        }
      }}
      className="inline-flex items-center gap-1.5 border border-wharf-500 px-3 py-1.5 text-xs text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
    >
      {copied ? <Check className="size-3.5 text-amber-400" /> : <Link2 className="size-3.5" />}
      <span className={copied ? 'text-amber-300' : ''}>{copied ? '已复制' : label}</span>
    </button>
  )
}

interface LightboxState {
  images: { src: string; alt: string }[]
  index: number
}

export function Prose({ html, className = '' }: { html: string; className?: string }) {
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)
  const lightboxOpen = lightbox !== null

  useEffect(() => {
    const root = containerRef.current
    if (!root || !html) return

    const cleanups: (() => void)[] = []
    root.querySelectorAll('pre').forEach((pre) => {
      pre.style.position = 'relative'
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = '复制'
      btn.className =
        'absolute right-2 top-2 border border-wharf-500 bg-wharf-900/90 px-2 py-0.5 font-sans text-[11px] leading-relaxed text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300'
      const onCopy = async () => {
        const text = (pre.querySelector('code')?.textContent ?? pre.textContent ?? '').trim()
        try {
          await navigator.clipboard.writeText(text)
          btn.textContent = '已复制'
        } catch {
          btn.textContent = '复制失败'
        }
        setTimeout(() => {
          btn.textContent = '复制'
        }, 1800)
      }
      btn.addEventListener('click', onCopy)
      pre.appendChild(btn)
      cleanups.push(() => {
        btn.removeEventListener('click', onCopy)
        btn.remove()
      })
    })

    root.querySelectorAll('img').forEach((img) => {
      img.loading = 'lazy'
      img.decoding = 'async'
      img.style.cursor = 'zoom-in'
    })

    return () => cleanups.forEach((fn) => fn())
  }, [html])

  const dialogRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  useDialogA11y(lightboxOpen, dialogRef, () => setLightbox(null), {
    initialFocus: () => closeBtnRef.current,
  })

  useEffect(() => {
    if (!lightboxOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setLightbox((cur) => cur && { ...cur, index: (cur.index - 1 + cur.images.length) % cur.images.length })
      if (e.key === 'ArrowRight') setLightbox((cur) => cur && { ...cur, index: (cur.index + 1) % cur.images.length })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxOpen])

  if (!html) return null

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    const img = target.closest('img')
    if (img && containerRef.current) {
      e.preventDefault()
      e.stopPropagation()
      const allImgs = Array.from(containerRef.current.querySelectorAll('img')).map((el) => ({
        src: el.currentSrc || el.src,
        alt: el.alt || '',
      }))
      const currentSrc = img.currentSrc || img.src
      const index = Math.max(0, allImgs.findIndex((item) => item.src === currentSrc))
      setLightbox({ images: allImgs, index })
      return
    }

    const anchor = target.closest('a')
    const href = anchor?.getAttribute('href')
    if (!href || e.metaKey || e.ctrlKey || e.shiftKey) return
    if (href.startsWith('#')) {
      e.preventDefault()
      let id = ''
      try {
        id = decodeURIComponent(href.slice(1))
      } catch {
        return
      }
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.history.replaceState(null, '', `#${encodeURIComponent(id)}`)
      return
    }
    if (!href.startsWith('/') || href.startsWith('//') || href.includes('\\')) return
    e.preventDefault()
    navigate(href)
  }

  const current = lightbox?.images[lightbox.index]

  return (
    <>
      <div ref={containerRef} className={`prose-wharf ${className}`} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightbox && current && (
              <motion.div
                ref={dialogRef}
                tabIndex={-1}
                className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/90 p-4 outline-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
                onClick={() => setLightbox(null)}
                role="dialog"
                aria-modal="true"
                aria-label="查看大图"
              >
                <div className="absolute right-4 top-4 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                  {lightbox.images.length > 1 && (
                    <span className="font-num text-xs text-salt-300 tabular-nums">
                      {lightbox.index + 1} / {lightbox.images.length}
                    </span>
                  )}
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setLightbox(null)}
                    aria-label="关闭大图"
                    className="inline-flex size-9 items-center justify-center border border-wharf-500 bg-wharf-900/90 text-salt-200 hover:border-amber-500 hover:text-amber-300"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <motion.img
                  key={current.src}
                  src={current.src}
                  alt={current.alt}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[82vh] max-w-[92vw] border border-wharf-600 bg-wharf-950 object-contain"
                />

                {current.alt && (
                  <p className="mt-3 max-w-2xl text-center text-xs text-salt-300">{current.alt}</p>
                )}

                {lightbox.images.length > 1 && (
                  <div className="mt-4 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox((cur) => cur && { ...cur, index: (cur.index - 1 + cur.images.length) % cur.images.length })
                      }
                      aria-label="上一张图"
                      className="inline-flex items-center gap-1 border border-wharf-500 bg-wharf-900/90 px-3 py-1.5 text-xs text-salt-200 hover:border-amber-500 hover:text-amber-300"
                    >
                      <ChevronLeft className="size-3.5" /> 上一张
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox((cur) => cur && { ...cur, index: (cur.index + 1) % cur.images.length })
                      }
                      aria-label="下一张图"
                      className="inline-flex items-center gap-1 border border-wharf-500 bg-wharf-900/90 px-3 py-1.5 text-xs text-salt-200 hover:border-amber-500 hover:text-amber-300"
                    >
                      下一张 <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  )
}

export function platformLabel(platform: string): string {
  const map: Record<string, string> = {
    qq: 'QQ 群',
    qqchannel: 'QQ 频道',
    discord: 'Discord',
    telegram: 'Telegram',
    github: 'GitHub',
    java: 'Java 版',
    bedrock: '基岩版',
  }
  return map[platform] || platform
}
