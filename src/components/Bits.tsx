import { Check, Copy } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router'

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

export function Prose({ html, className = '' }: { html: string; className?: string }) {
  const navigate = useNavigate()
  if (!html) return null
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest('a')
    const href = anchor?.getAttribute('href')
    if (!href || e.metaKey || e.ctrlKey || e.shiftKey) return
    if (href.startsWith('#')) {
      e.preventDefault()
      const id = decodeURIComponent(href.slice(1))
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.history.replaceState(null, '', `#${encodeURIComponent(id)}`)
      return
    }
    if (!href.startsWith('/') || href.startsWith('//')) return
    e.preventDefault()
    navigate(href)
  }
  return <div className={`prose-wharf ${className}`} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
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
