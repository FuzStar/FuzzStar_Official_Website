import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  Anchor,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'

const API_STORAGE_KEY = 'fz-gb-api'
const ENV_API_BASE = (import.meta.env.VITE_GUESTBOOK_API || '').trim()
const PAGE_SIZE = 20

interface SessionUser {
  sub: string
  username: string
  nickname: string
  avatar: string | null
}

interface MessageItem {
  id: number
  nickname: string
  avatar: string | null
  content: string
  createdAt: string
  isMine?: boolean
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const pick = (t: string) => parts.find((p) => p.type === t)?.value || ''
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`
}

function Avatar({ url, name }: { url: string | null; name: string }) {
  const [broken, setBroken] = useState(false)
  if (url && !broken) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="size-10 shrink-0 rounded-full border border-wharf-600 bg-wharf-950 object-cover"
      />
    )
  }
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 font-semibold text-amber-300">
      {Array.from(name || '客')[0]}
    </span>
  )
}

export function Guestbook() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [apiInput, setApiInput] = useState(() => {
    try {
      return localStorage.getItem(API_STORAGE_KEY) || localStorage.getItem('fz-gb-admin-api') || ENV_API_BASE
    } catch {
      return ENV_API_BASE
    }
  })
  const [apiBase, setApiBase] = useState(() => apiInput.trim().replace(/\/+$/, ''))
  const [showApiSettings, setShowApiSettings] = useState(!apiBase)

  const [user, setUser] = useState<SessionUser | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [muted, setMuted] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)

  const [messages, setMessages] = useState<MessageItem[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState('')

  const [content, setContent] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef<number | null>(null)

  const showNotice = useCallback((text: string) => {
    setNotice(text)
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(''), 3600)
  }, [])

  useEffect(() => {
    const loginError = searchParams.get('login_error')
    if (loginError) {
      setFormError(`登录未能完成（${loginError}），请重试或联系管理组。`)
      const next = new URLSearchParams(searchParams)
      next.delete('login_error')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const fetchMe = useCallback(
    async (base: string) => {
      if (!base) {
        setAuthChecked(true)
        return
      }
      try {
        const res = await fetch(`${base}/api/auth/me`, { credentials: 'include' })
        const data = await res.json()
        if (data.authenticated && data.user) {
          setUser(data.user)
          setMuted(Boolean(data.muted))
          setIsAdmin(Boolean(data.isAdmin))
        } else {
          setUser(null)
          setMuted(false)
          setIsAdmin(false)
        }
      } catch {
        setUser(null)
      } finally {
        setAuthChecked(true)
      }
    },
    [],
  )

  const fetchMessages = useCallback(
    async (base: string, targetPage: number) => {
      if (!base) {
        setLoadingList(false)
        setListError('尚未配置留言板接口地址，请点击右上角「接口设置」填写。')
        return
      }
      setLoadingList(true)
      setListError('')
      try {
        const res = await fetch(`${base}/api/messages?page=${targetPage}&limit=${PAGE_SIZE}`, {
          credentials: 'include',
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setListError(data.error || `加载失败（HTTP ${res.status}）`)
          return
        }
        setMessages(Array.isArray(data.messages) ? data.messages : [])
        setTotal(Number(data.total || 0))
        setPages(Math.max(1, Number(data.pages || 1)))
        if (targetPage > Math.max(1, Number(data.pages || 1))) {
          setPage(Math.max(1, Number(data.pages || 1)))
        }
      } catch {
        setListError('暂时连不上留言板服务，请稍后再试。')
      } finally {
        setLoadingList(false)
      }
    },
    [],
  )

  useEffect(() => {
    void fetchMe(apiBase)
  }, [apiBase, fetchMe])

  useEffect(() => {
    void fetchMessages(apiBase, page)
  }, [apiBase, page, fetchMessages])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  useEffect(() => {
    const onFocus = () => void fetchMe(apiBase)
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [apiBase, fetchMe])

  function saveApiBase() {
    const clean = apiInput.trim().replace(/\/+$/, '')
    setApiInput(clean)
    setApiBase(clean)
    try {
      if (clean) localStorage.setItem(API_STORAGE_KEY, clean)
      else localStorage.removeItem(API_STORAGE_KEY)
    } catch {
      // ignore storage failure
    }
    setShowApiSettings(false)
    setPage(1)
    void fetchMe(clean)
    void fetchMessages(clean, 1)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = content.trim()
    if (!text || submitting || cooldown > 0 || !apiBase) return
    setSubmitting(true)
    setFormError('')
    try {
      const res = await fetch(`${apiBase}/api/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, website: honeypot }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) {
        setUser(null)
        setFormError('登录状态已过期，请重新登录后再发。')
        return
      }
      if (res.status === 403 && data.code === 'MUTED') {
        setMuted(true)
        setFormError(data.error || '你已被留言区禁言。')
        return
      }
      if (res.status === 429) {
        if (data.retryAfter) setCooldown(Number(data.retryAfter))
        setFormError(data.error || '发送太频繁，请稍后再试。')
        return
      }
      if (!res.ok) {
        setFormError(data.error || `发送失败（HTTP ${res.status}）`)
        return
      }
      setContent('')
      setHoneypot('')
      showNotice('留言已送达，欢迎常来夜港坐坐')
      if (page === 1) {
        await fetchMessages(apiBase, 1)
      } else {
        setPage(1)
      }
      void fetchMe(apiBase)
    } catch {
      setFormError('网络异常，留言未发出，请稍后再试。')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: number) {
    if (!apiBase || !window.confirm('确定删除这条留言吗？删除后不可恢复。')) return
    try {
      const res = await fetch(`${apiBase}/api/messages/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        showNotice(data.error || '删除失败')
        return
      }
      showNotice('留言已删除')
      const nextTarget = messages.length === 1 && page > 1 ? page - 1 : page
      if (nextTarget !== page) setPage(nextTarget)
      else await fetchMessages(apiBase, page)
      void fetchMe(apiBase)
    } catch {
      showNotice('网络异常，删除失败')
    }
  }

  async function handleLogout() {
    if (!apiBase) return
    try {
      await fetch(`${apiBase}/api/auth/logout`, { method: 'POST', credentials: 'include' })
    } finally {
      setUser(null)
      setMuted(false)
      setIsAdmin(false)
      void fetchMessages(apiBase, page)
    }
  }

  return (
    <div className="wharf-wide py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-wharf-700 pb-6">
          <div>
            <div className="font-mono text-xs tracking-widest text-amber-400">HARBOR LOGBOOK · 船员留言簿</div>
            <h1 className="mt-2 text-2xl font-bold text-salt-100 sm:text-3xl">夜港留言簿</h1>
            <p className="mt-2 text-sm text-salt-300">
              靠岸的船员留下一句话。登录后发言，彼此友善，不说违心话也不扔垃圾广告。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void fetchMessages(apiBase, page)
                void fetchMe(apiBase)
              }}
              disabled={loadingList || !apiBase}
              className="inline-flex items-center gap-1.5 border border-wharf-600 bg-wharf-900 px-3 py-2 text-xs text-salt-100 transition-colors hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              刷新
            </button>
            <button
              type="button"
              onClick={() => {
                setApiInput(apiBase)
                setShowApiSettings((v) => !v)
              }}
              className="inline-flex items-center gap-1.5 border border-wharf-600 bg-wharf-900 px-3 py-2 text-xs text-salt-100 transition-colors hover:border-amber-500/50 hover:text-amber-300"
            >
              <Settings2 className="size-3.5" />
              接口设置
            </button>
          </div>
        </div>

        {showApiSettings && (
          <div className="mt-5 border border-amber-500/40 bg-wharf-900 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-salt-100">留言板接口地址</div>
              <button
                type="button"
                onClick={() => setShowApiSettings(false)}
                className="text-salt-300 hover:text-salt-100"
                aria-label="关闭接口设置"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-salt-300">
              默认由 <code className="font-mono text-amber-300">VITE_GUESTBOOK_API</code> 提供，临时改地址会存在当前浏览器本地。
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={apiInput}
                onChange={(e) => setApiInput(e.target.value)}
                placeholder="https://boardapi.fuzstar.org"
                className="flex-1 border border-wharf-600 bg-wharf-950 px-3 py-2 font-mono text-xs text-salt-100 outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={saveApiBase}
                className="border border-amber-500 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25"
              >
                保存并连接
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="mt-5 border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{notice}</div>
        )}

        <div className="mt-6 border border-wharf-600 bg-wharf-900/90 p-5 sm:p-6">
          {!authChecked ? (
            <div className="flex items-center gap-2 text-sm text-salt-300">
              <Loader2 className="size-4 animate-spin" />
              正在确认登录状态…
            </div>
          ) : user ? (
            <form onSubmit={handleSubmit}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar url={user.avatar} name={user.nickname} />
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-salt-100">
                      {user.nickname}
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1 border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-normal text-amber-300">
                          <ShieldCheck className="size-3" />
                          管理组
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-salt-500">已登录 · 昵称由统一身份账号提供</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isAdmin && (
                    <Link
                      to="/admin/guestbook"
                      className="inline-flex items-center gap-1 border border-wharf-600 bg-wharf-950 px-2.5 py-1.5 text-xs text-amber-300 transition-colors hover:border-amber-500/50"
                    >
                      <ShieldCheck className="size-3.5" />
                      进入管理台
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 border border-wharf-600 bg-wharf-950 px-2.5 py-1.5 text-xs text-salt-300 transition-colors hover:text-salt-100"
                  >
                    <LogOut className="size-3.5" />
                    退出登录
                  </button>
                </div>
              </div>

              {muted ? (
                <div className="mt-4 border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  你当前处于留言区禁言状态，如有疑问请联系社区管理组。
                </div>
              ) : (
                <>
                  <div className="mt-4">
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      maxLength={300}
                      rows={4}
                      placeholder="写下一句想说的话……（1～300 字，不支持外链，友善交流）"
                      className="w-full resize-y border border-wharf-600 bg-wharf-950 p-3 text-sm leading-relaxed text-salt-100 placeholder:text-salt-500 focus:border-amber-500/60 focus:outline-none"
                    />
                    <label className="hidden" aria-hidden="true">
                      请勿填写此栏
                      <input
                        type="text"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </label>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-salt-500">{Array.from(content).length}/300</span>
                    <button
                      type="submit"
                      disabled={!content.trim() || submitting || cooldown > 0}
                      className="inline-flex items-center gap-2 border border-amber-500 bg-amber-500 px-5 py-2 text-sm font-semibold text-wharf-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:border-wharf-600 disabled:bg-wharf-800 disabled:text-salt-500"
                    >
                      {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                      {cooldown > 0 ? `请等 ${cooldown} 秒` : '发布留言'}
                    </button>
                  </div>
                </>
              )}
            </form>
          ) : (
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 font-semibold text-salt-100">
                  <Anchor className="size-4 text-amber-400" />
                  登录后才能留言，看留言不用登录
                </div>
                <p className="mt-1 text-xs text-salt-300">使用社区统一账号登录，昵称会自动同步，他人无法冒充。</p>
              </div>
              <button
                type="button"
                disabled={!apiBase}
                onClick={() => {
                  window.location.href = `${apiBase}/auth/login?return_to=${encodeURIComponent('/guestbook')}`
                }}
                className="inline-flex items-center gap-2 border border-amber-500 bg-amber-500 px-4 py-2.5 text-sm font-semibold text-wharf-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
              >
                <LogIn className="size-4" />
                登录后留言
              </button>
            </div>
          )}
          {formError && (
            <div className="mt-4 border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">{formError}</div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-salt-100">
            <MessageSquare className="size-4 text-amber-400" />
            船员留言
            <span className="font-mono text-xs font-normal text-salt-500">({total})</span>
          </div>
          <span className="font-mono text-xs text-salt-500">
            第 {page} / {pages} 页
          </span>
        </div>

        {listError && (
          <div className="mt-4 border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{listError}</div>
        )}

        {loadingList && messages.length === 0 ? (
          <div className="mt-4 flex items-center justify-center gap-2 border border-wharf-700 bg-wharf-900/60 py-16 text-sm text-salt-300">
            <Loader2 className="size-4 animate-spin" />
            正在装载留言…
          </div>
        ) : !listError && messages.length === 0 ? (
          <div className="mt-4 border border-dashed border-wharf-600 bg-wharf-900/50 py-16 text-center">
            <Anchor className="mx-auto size-7 text-salt-500" />
            <p className="mt-3 text-sm text-salt-300">港口还很安静，第一条留言等你写下。</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {messages.map((m) => (
              <article key={m.id} className="border border-wharf-700 bg-wharf-900/85 p-4 transition-colors hover:border-wharf-500 sm:p-5">
                <div className="flex items-start gap-3">
                  <Avatar url={m.avatar} name={m.nickname} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-salt-100">{m.nickname}</span>
                        <time className="font-mono text-xs text-salt-500">{formatTime(m.createdAt)}</time>
                      </div>
                      {m.isMine && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(m.id)}
                          className="inline-flex items-center gap-1 text-xs text-salt-500 transition-colors hover:text-red-300"
                        >
                          <Trash2 className="size-3.5" />
                          删除
                        </button>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-salt-100">{m.content}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1 || loadingList}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 border border-wharf-600 bg-wharf-900 px-3 py-2 text-xs text-salt-100 disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
              上一页
            </button>
            <span className="font-mono text-xs text-salt-300">
              {page} / {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages || loadingList}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 border border-wharf-600 bg-wharf-900 px-3 py-2 text-xs text-salt-100 disabled:opacity-40"
            >
              下一页
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}

        <p className="mt-8 text-center text-xs text-salt-500">
          留言内容仅代表作者本人观点 · 如有违规内容请联系管理组处理 ·{' '}
          <Link to="/terms" className="text-salt-300 underline-offset-2 hover:text-amber-300 hover:underline">
            社区公约
          </Link>
        </p>
      </div>
    </div>
  )
}
