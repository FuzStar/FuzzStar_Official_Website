import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  UserX,
  Volume2,
  X,
} from 'lucide-react'

const API_STORAGE_KEY = 'fz-gb-admin-api'
const TOKEN_SESSION_KEY = 'fz-gb-admin-token'
const ENV_API_BASE = (import.meta.env.VITE_GUESTBOOK_API || '').trim()

type StatusFilter = 'all' | 'visible' | 'hidden'
type AccessMode = 'session' | 'token' | null

interface MeInfo {
  authenticated: boolean
  isAdmin?: boolean
  muted?: boolean
  user?: { sub: string; username: string; nickname: string; avatar: string | null }
}

interface AdminMessage {
  id: number
  nickname: string
  avatar: string | null
  content: string
  createdAt: string
  userSub: string
  status: 'visible' | 'hidden' | string
  ipHash: string | null
}

interface MuteItem {
  userSub: string
  reason: string
  createdAt: string
}

interface ToastItem {
  id: number
  kind: 'success' | 'error' | 'info'
  text: string
}

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('zh-CN', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function Avatar({ src, name }: { src: string | null; name: string }) {
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="size-10 shrink-0 rounded-full border border-wharf-600 object-cover"
      />
    )
  }
  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-wharf-600 bg-wharf-900 font-medium text-amber-300">
      {(name || '?').slice(0, 1)}
    </div>
  )
}

export function GuestbookAdmin() {
  const [apiInput, setApiInput] = useState(() => {
    try {
      return localStorage.getItem(API_STORAGE_KEY) || ENV_API_BASE
    } catch {
      return ENV_API_BASE
    }
  })
  const [apiBase, setApiBase] = useState(() => apiInput.trim().replace(/\/+$/, ''))
  const [showApiSettings, setShowApiSettings] = useState(false)

  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem(TOKEN_SESSION_KEY) || ''
    } catch {
      return ''
    }
  })
  const [tokenInput, setTokenInput] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const [accessMode, setAccessMode] = useState<AccessMode>(null)
  const [checkingAuth, setCheckingAuth] = useState(false)
  const [authError, setAuthError] = useState('')
  const [me, setMe] = useState<MeInfo | null>(null)

  const [tab, setTab] = useState<'messages' | 'mutes'>('messages')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  const [messages, setMessages] = useState<AdminMessage[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [counts, setCounts] = useState({ all: 0, visible: 0, hidden: 0 })
  const [mutes, setMutes] = useState<MuteItem[]>([])
  const [loading, setLoading] = useState(false)
  const [actionBusy, setActionBusy] = useState<number | string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<AdminMessage | null>(null)
  const [muteTarget, setMuteTarget] = useState<{ userSub: string; nickname?: string } | null>(null)
  const [muteReason, setMuteReason] = useState('')
  const [manualSub, setManualSub] = useState('')
  const [manualReason, setManualReason] = useState('')

  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastSeq = useRef(0)
  const loadSeq = useRef(0)

  const pushToast = useCallback((kind: ToastItem['kind'], text: string) => {
    const id = ++toastSeq.current
    setToasts((prev) => [...prev.slice(-4), { id, kind, text }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500)
  }, [])

  // 从 FurID 回调带回 ?login_error= 时给出提示并清理地址栏
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const err = params.get('login_error')
    if (err) {
      pushToast('error', `FurID 登录失败：${err}（请确认应用已审核且已加入 ADMIN_USER_SUBS）`)
      params.delete('login_error')
      const next = window.location.pathname + (params.toString() ? `?${params}` : '')
      window.history.replaceState({}, '', next)
    }
  }, [pushToast])

  const request = useCallback(
    async (path: string, init: RequestInit = {}, overrideBase?: string, overrideToken?: string) => {
      const base = (overrideBase ?? apiBase).replace(/\/+$/, '')
      if (!base) throw new Error('请先填写留言板 API 地址')
      const bearer = overrideToken !== undefined ? overrideToken : token
      const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) }
      if (init.body !== undefined && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
      if (bearer) headers.Authorization = `Bearer ${bearer}`
      const res = await fetch(`${base}${path}`, { ...init, headers, credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const err = new Error((data as { error?: string }).error || `请求失败（HTTP ${res.status}）`) as Error & { status?: number }
        err.status = res.status
        throw err
      }
      return data as Record<string, unknown>
    },
    [apiBase, token],
  )

  const copyText = useCallback(
    async (value: string, label: string) => {
      try {
        await navigator.clipboard.writeText(value)
        pushToast('success', `已复制${label}`)
      } catch {
        pushToast('error', '复制失败，请手动选择复制')
      }
    },
    [pushToast],
  )

  const checkAuth = useCallback(async (baseOverride?: string, tokenOverride?: string) => {
    const base = (baseOverride ?? apiBase).trim().replace(/\/+$/, '')
    if (!base) {
      setAccessMode(null)
      setAuthError('')
      return
    }
    setCheckingAuth(true)
    setAuthError('')
    try {
      const meRes = await fetch(`${base}/api/auth/me`, { credentials: 'include' })
      const meData = (await meRes.json().catch(() => ({ authenticated: false }))) as MeInfo
      setMe(meData)

      const activeToken = tokenOverride !== undefined ? tokenOverride : token
      if (activeToken) {
        const probe = await fetch(`${base}/api/admin/messages?limit=1`, {
          headers: { Authorization: `Bearer ${activeToken}` },
          credentials: 'include',
        })
        if (probe.ok) {
          setToken(activeToken)
          try {
            sessionStorage.setItem(TOKEN_SESSION_KEY, activeToken)
          } catch {
            /* 隐私模式下可能不可写，内存态仍可用 */
          }
          setAccessMode('token')
          return
        }
        // 保存的令牌已失效则清掉，继续尝试 FurID 会话
        setToken('')
        try {
          sessionStorage.removeItem(TOKEN_SESSION_KEY)
        } catch {
          /* ignore */
        }
      }

      if (meRes.ok && meData.authenticated && meData.isAdmin) {
        setAccessMode('session')
      } else {
        setAccessMode(null)
      }
    } catch (e) {
      setAccessMode(null)
      setAuthError(e instanceof Error ? `无法连接 API：${e.message}（检查地址、HTTPS 证书、CORS 与 SITE_ORIGINS 白名单）` : '连接 API 失败')
    } finally {
      setCheckingAuth(false)
    }
  }, [apiBase, token])

  useEffect(() => {
    void checkAuth()
    // 仅在初始与切换 API 地址时自动探测；令牌变化由显式解锁/锁定触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase])

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadAll = useCallback(async () => {
    if (!accessMode) return
    const seq = ++loadSeq.current
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), status: statusFilter })
      if (query) params.set('q', query)
      const countParam = (s: string) => new URLSearchParams({ status: s, limit: '1' }).toString()
      const [listRes, allRes, visRes, hidRes, mutesRes] = await Promise.all([
        request(`/api/admin/messages?${params}`),
        request(`/api/admin/messages?${countParam('all')}`),
        request(`/api/admin/messages?${countParam('visible')}`),
        request(`/api/admin/messages?${countParam('hidden')}`),
        request('/api/admin/mutes'),
      ])
      if (seq !== loadSeq.current) return
      const nextTotal = Number(listRes.total || 0)
      const nextLimit = Number(listRes.limit || limit)
      const nextPages = Math.max(1, Number(listRes.pages || Math.ceil(nextTotal / nextLimit) || 1))
      if (page > nextPages) {
        setPage(nextPages)
        return
      }
      setMessages((listRes.messages as AdminMessage[]) || [])
      setTotal(nextTotal)
      setPages(nextPages)
      setCounts({ all: Number(allRes.total || 0), visible: Number(visRes.total || 0), hidden: Number(hidRes.total || 0) })
      setMutes(((mutesRes.mutes as MuteItem[]) || []).filter((m) => m && m.userSub))
    } catch (e) {
      if (seq !== loadSeq.current) return
      const err = e as Error & { status?: number }
      if (err.status === 401) {
        setAccessMode(null)
        pushToast('error', '管理凭证已失效，请重新登录或输入令牌')
      } else {
        pushToast('error', err.message)
      }
    } finally {
      if (seq === loadSeq.current) setLoading(false)
    }
  }, [accessMode, page, limit, statusFilter, query, request, pushToast])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // ESC 关闭弹窗
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDeleteTarget(null)
        setMuteTarget(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const mutedSet = useMemo(() => new Set(mutes.map((m) => m.userSub)), [mutes])

  const saveApiBase = (e: FormEvent) => {
    e.preventDefault()
    const clean = apiInput.trim().replace(/\/+$/, '')
    if (clean && !/^https?:\/\//i.test(clean)) {
      pushToast('error', 'API 地址需以 http:// 或 https:// 开头')
      return
    }
    setApiInput(clean)
    try {
      if (clean) localStorage.setItem(API_STORAGE_KEY, clean)
      else localStorage.removeItem(API_STORAGE_KEY)
    } catch {
      /* ignore */
    }
    if (clean === apiBase) void checkAuth(clean)
    else setApiBase(clean)
    setShowApiSettings(false)
  }

  const unlockWithToken = async (e: FormEvent) => {
    e.preventDefault()
    const t = tokenInput.trim()
    if (!t || !apiBase) return
    setUnlocking(true)
    setAuthError('')
    try {
      await request('/api/admin/messages?limit=1', {}, apiBase, t)
      setToken(t)
      setTokenInput('')
      try {
        sessionStorage.setItem(TOKEN_SESSION_KEY, t)
      } catch {
        /* ignore */
      }
      setAccessMode('token')
      pushToast('success', '令牌验证通过，已进入管理台')
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '令牌验证失败')
    } finally {
      setUnlocking(false)
    }
  }

  const lockAdmin = async (alsoLogoutFurid = false) => {
    if (alsoLogoutFurid && apiBase) {
      try {
        await fetch(`${apiBase}/api/auth/logout`, { method: 'POST', credentials: 'include' })
      } catch {
        /* ignore */
      }
    }
    setToken('')
    setTokenInput('')
    setAccessMode(null)
    setMessages([])
    try {
      sessionStorage.removeItem(TOKEN_SESSION_KEY)
    } catch {
      /* ignore */
    }
    void checkAuth(apiBase, '')
    pushToast('info', alsoLogoutFurid ? '已退出 FurID 并锁定管理台' : '已锁定管理台（清除本页令牌）')
  }

  const changeStatus = async (m: AdminMessage, next: 'visible' | 'hidden') => {
    setActionBusy(m.id)
    try {
      await request(`/api/admin/messages/${m.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) })
      pushToast('success', next === 'hidden' ? `已隐藏 #${m.id} 的留言` : `已恢复 #${m.id} 的留言`)
      await loadAll()
    } catch (e) {
      pushToast('error', e instanceof Error ? e.message : '操作失败')
    } finally {
      setActionBusy(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setActionBusy(deleteTarget.id)
    try {
      await request(`/api/admin/messages/${deleteTarget.id}`, { method: 'DELETE' })
      pushToast('success', `已彻底删除留言 #${deleteTarget.id}`)
      setDeleteTarget(null)
      await loadAll()
    } catch (e) {
      pushToast('error', e instanceof Error ? e.message : '删除失败')
    } finally {
      setActionBusy(null)
    }
  }

  const submitMute = async (e?: FormEvent) => {
    e?.preventDefault()
    const sub = (muteTarget?.userSub || manualSub).trim()
    const reason = (muteTarget ? muteReason : manualReason).trim()
    if (!sub) return
    setActionBusy(`mute:${sub}`)
    try {
      await request('/api/admin/mutes', { method: 'POST', body: JSON.stringify({ userSub: sub, reason }) })
      pushToast('success', `已禁言用户 ${sub.slice(0, 12)}${sub.length > 12 ? '…' : ''}`)
      setMuteTarget(null)
      setMuteReason('')
      setManualSub('')
      setManualReason('')
      await loadAll()
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : '禁言失败')
    } finally {
      setActionBusy(null)
    }
  }

  const unmute = async (sub: string) => {
    setActionBusy(`unmute:${sub}`)
    try {
      await request(`/api/admin/mutes/${encodeURIComponent(sub)}`, { method: 'DELETE' })
      pushToast('success', '已解除禁言')
      await loadAll()
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : '解禁失败')
    } finally {
      setActionBusy(null)
    }
  }

  const jumpPageInput = useRef<HTMLInputElement>(null)

  return (
    <div className="wharf-wide py-10 sm:py-14">
      {/* 页头 */}
      <div className="flex flex-col gap-4 border-b border-wharf-700 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="sign-kicker flex items-center gap-2 text-xs text-amber-400">
            <ShieldCheck className="size-4" />
            STAFF ONLY · GUESTBOOK CONSOLE
          </div>
          <h1 className="sign-title mt-2 text-3xl sm:text-4xl">留言板管理台</h1>
          <p className="mt-2 text-sm text-salt-300">管理社区留言与禁言名单。本页不被搜索引擎索引，也不会出现在公开导航中。</p>
        </div>
        <button
          type="button"
          onClick={() => setShowApiSettings((v) => !v)}
          className="inline-flex self-start items-center gap-2 border border-wharf-600 bg-wharf-950 px-3.5 py-2 text-xs text-salt-300 transition-colors hover:border-amber-500/60 hover:text-amber-300 sm:self-auto"
        >
          <Settings2 className="size-3.5" />
          接口地址设置
        </button>
      </div>

      {/* API 地址设置 */}
      {(showApiSettings || !apiBase) && (
        <form onSubmit={saveApiBase} className="mt-6 border border-wharf-600 bg-wharf-950 p-5">
          <label htmlFor="gb-api-base" className="block text-sm font-medium text-salt-100">
            留言板后端 API 地址
          </label>
          <p className="mt-1 text-xs text-salt-500">
            例如 <span className="font-mono text-salt-300">https://boardapi.fuzstar.org</span>（不带末尾斜杠）。也可在构建时配置环境变量{' '}
            <span className="font-mono text-salt-300">VITE_GUESTBOOK_API</span> 预填。后端 <span className="font-mono text-salt-300">SITE_ORIGINS</span>{' '}
            需包含当前站点域名。
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              id="gb-api-base"
              type="url"
              value={apiInput}
              onChange={(e) => setApiInput(e.target.value)}
              placeholder="https://你的留言板接口域名"
              className="min-w-0 flex-1 border border-wharf-600 bg-wharf-900 px-3 py-2 font-mono text-sm text-salt-100 outline-none placeholder:text-salt-500 focus:border-amber-500"
            />
            <button
              type="submit"
              className="border border-amber-500/60 bg-amber-500/15 px-4 py-2 text-sm text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              保存并连接
            </button>
          </div>
        </form>
      )}

      {authError && (
        <div className="mt-6 flex items-start gap-3 border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" />
          <div className="min-w-0 flex-1">{authError}</div>
          <button type="button" onClick={() => setAuthError('')} aria-label="关闭提示" className="text-red-300 hover:text-red-100">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* 未解锁：双模式登录卡片 */}
      {!accessMode ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="border border-wharf-600 bg-wharf-950 p-6">
            <div className="flex items-center gap-2.5 text-amber-300">
              <LogIn className="size-5" />
              <h2 className="sign-title text-xl">方式一 · FurID 账号登录</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-salt-300">
              推荐日常使用。后端 <span className="font-mono text-salt-300">.env</span> 配置{' '}
              <span className="font-mono text-salt-300">ADMIN_USER_SUBS</span> 后，管理员用自己的 FurID 登录即可直接操作，无需接触令牌。
            </p>

            <div className="mt-5 border border-wharf-700 bg-wharf-900/60 p-4">
              {me?.authenticated && me.user ? (
                <div className="flex items-center gap-3">
                  <Avatar src={me.user.avatar} name={me.user.nickname} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-salt-100">{me.user.nickname}</span>
                      <span
                        className={`border px-1.5 py-0.5 text-[11px] ${
                          me.isAdmin ? 'border-emerald-500/40 text-emerald-300' : 'border-amber-500/40 text-amber-300'
                        }`}
                      >
                        {me.isAdmin ? '在管理员白名单' : '非管理员账号'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyText(me.user!.sub, '用户 sub')}
                      className="mt-1 inline-flex max-w-full items-center gap-1 truncate font-mono text-xs text-salt-500 hover:text-amber-300"
                      title="点击复制完整 sub"
                    >
                      <span className="truncate">{me.user.sub}</span>
                      <Copy className="size-3 shrink-0" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-salt-300">当前浏览器尚未登录 FurID 会话。</p>
              )}
            </div>

            {me?.authenticated && !me.isAdmin && (
              <p className="mt-3 text-xs leading-relaxed text-amber-300/90">
                当前账号不在 <span className="font-mono">ADMIN_USER_SUBS</span> 白名单中。请把上方复制的 <span className="font-mono">sub</span>{' '}
                加入后端环境变量并重启服务，或切换账号登录。
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!apiBase || checkingAuth}
                onClick={() => {
                  window.location.href = `${apiBase}/auth/login?return_to=${encodeURIComponent('/admin/guestbook')}`
                }}
                className="inline-flex items-center gap-2 border border-amber-500/60 bg-amber-500/15 px-4 py-2 text-sm text-amber-200 transition-colors hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogIn className="size-4" />
                {me?.authenticated ? '切换 FurID 账号' : '前往 FurID 登录'}
              </button>
              {me?.authenticated && (
                <button
                  type="button"
                  onClick={() => void lockAdmin(true)}
                  className="inline-flex items-center gap-1.5 border border-wharf-600 px-3 py-2 text-xs text-salt-300 hover:text-salt-100"
                >
                  <LogOut className="size-3.5" />
                  退出当前 FurID 会话
                </button>
              )}
            </div>
          </section>

          <section className="border border-wharf-600 bg-wharf-950 p-6">
            <div className="flex items-center gap-2.5 text-amber-300">
              <KeyRound className="size-5" />
              <h2 className="sign-title text-xl">方式二 · 管理令牌解锁</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-salt-300">
              适合临时处理或还没配置白名单时使用。输入后端环境变量 <span className="font-mono text-salt-300">ADMIN_TOKEN</span>。
            </p>
            <form onSubmit={unlockWithToken} className="mt-5 space-y-4">
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="粘贴 ADMIN_TOKEN"
                autoComplete="off"
                className="w-full border border-wharf-600 bg-wharf-900 px-3.5 py-2.5 font-mono text-sm text-salt-100 outline-none placeholder:font-sans placeholder:text-salt-500 focus:border-amber-500"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={!apiBase || !tokenInput.trim() || unlocking}
                  className="inline-flex items-center gap-2 border border-amber-500/60 bg-amber-500/15 px-4 py-2 text-sm text-amber-200 transition-colors hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {unlocking ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
                  验证并进入管理台
                </button>
                {checkingAuth && <span className="text-xs text-salt-500">正在探测连接与登录态…</span>}
              </div>
            </form>
            <p className="mt-5 text-xs leading-relaxed text-salt-500">
              安全说明：令牌仅保存在当前标签页的 <span className="font-mono">sessionStorage</span> 中，刷新页面保持登录，关闭标签页即自动清除，不会写入长期存储。
            </p>
          </section>
        </div>
      ) : (
        /* 已解锁：管理工作台 */
        <div className="mt-8 space-y-6">
          {/* 状态条 */}
          <div className="flex flex-col gap-3 border border-wharf-600 bg-wharf-950 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-salt-300">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="size-3.5" />
                {accessMode === 'token' ? '令牌模式已授权' : `FurID 会话已授权（${me?.user?.nickname || '管理员'}）`}
              </span>
              <span className="font-mono text-salt-500">{apiBase}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadAll()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 border border-wharf-600 px-3 py-1.5 text-xs text-salt-100 transition-colors hover:border-amber-500/50 hover:text-amber-300"
              >
                <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
                刷新
              </button>
              <button
                type="button"
                onClick={() => void lockAdmin(false)}
                className="inline-flex items-center gap-1.5 border border-wharf-600 px-3 py-1.5 text-xs text-salt-300 transition-colors hover:border-red-400/50 hover:text-red-300"
              >
                <LogOut className="size-3.5" />
                锁定并退出管理
              </button>
            </div>
          </div>

          {/* 统计卡 */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: '全部留言', value: counts.all, active: tab === 'messages' && statusFilter === 'all', onClick: () => { setTab('messages'); setStatusFilter('all'); setPage(1) } },
              { label: '公开显示中', value: counts.visible, active: tab === 'messages' && statusFilter === 'visible', onClick: () => { setTab('messages'); setStatusFilter('visible'); setPage(1) } },
              { label: '已隐藏', value: counts.hidden, active: tab === 'messages' && statusFilter === 'hidden', onClick: () => { setTab('messages'); setStatusFilter('hidden'); setPage(1) } },
              { label: '禁言名单人数', value: mutes.length, active: tab === 'mutes', onClick: () => setTab('mutes') },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={s.onClick}
                className={`border p-4 text-left transition-colors ${
                  s.active ? 'border-amber-500/60 bg-amber-500/10' : 'border-wharf-600 bg-wharf-950 hover:border-wharf-500'
                }`}
              >
                <div className="text-xs text-salt-300">{s.label}</div>
                <div className="font-num mt-1 text-3xl text-salt-100 tabular-nums">{s.value}</div>
              </button>
            ))}
          </div>

          {/* 主选项卡 */}
          <div className="flex items-center gap-1 border-b border-wharf-700">
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm transition-colors ${
                tab === 'messages' ? 'border-amber-400 text-amber-300' : 'border-transparent text-salt-300 hover:text-salt-100'
              }`}
            >
              <MessageSquare className="size-4" />
              留言管理
            </button>
            <button
              type="button"
              onClick={() => setTab('mutes')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm transition-colors ${
                tab === 'mutes' ? 'border-amber-400 text-amber-300' : 'border-transparent text-salt-300 hover:text-salt-100'
              }`}
            >
              <UserX className="size-4" />
              禁言名单
              <span className="rounded bg-wharf-800 px-1.5 py-0.5 font-num text-xs text-salt-300 tabular-nums">{mutes.length}</span>
            </button>
          </div>

          {tab === 'messages' ? (
            <div className="space-y-4">
              {/* 筛选工具栏 */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', '全部', counts.all],
                      ['visible', '显示中', counts.visible],
                      ['hidden', '已隐藏', counts.hidden],
                    ] as const
                  ).map(([key, label, n]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setStatusFilter(key)
                        setPage(1)
                      }}
                      className={`border px-3 py-1.5 text-xs transition-colors ${
                        statusFilter === key
                          ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                          : 'border-wharf-600 bg-wharf-950 text-salt-300 hover:text-salt-100'
                      }`}
                    >
                      {label} <span className="font-num ml-1 tabular-nums opacity-80">{n}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-salt-500" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="搜索昵称、正文或用户 sub…"
                      className="w-full border border-wharf-600 bg-wharf-950 py-2 pl-9 pr-8 text-sm text-salt-100 outline-none placeholder:text-salt-500 focus:border-amber-500 sm:w-72"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => setSearchInput('')}
                        aria-label="清空搜索"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-salt-500 hover:text-salt-100"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value))
                      setPage(1)
                    }}
                    aria-label="每页条数"
                    className="border border-wharf-600 bg-wharf-950 px-2.5 py-2 text-xs text-salt-300 outline-none focus:border-amber-500"
                  >
                    <option value={20}>每页 20 条</option>
                    <option value={50}>每页 50 条</option>
                    <option value={100}>每页 100 条</option>
                  </select>
                </div>
              </div>

              {/* 留言列表 */}
              {loading && messages.length === 0 ? (
                <div className="flex items-center justify-center gap-2 border border-wharf-700 bg-wharf-950 py-16 text-sm text-salt-300">
                  <Loader2 className="size-4 animate-spin" /> 正在加载留言…
                </div>
              ) : messages.length === 0 ? (
                <div className="border border-wharf-700 bg-wharf-950 py-16 text-center">
                  <MessageSquare className="mx-auto size-8 text-salt-500" />
                  <p className="mt-3 text-sm text-salt-300">{query ? '没有找到匹配搜索条件的留言' : '这里空空如也，暂时没有符合条件的留言'}</p>
                </div>
              ) : (
                <div className={`space-y-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                  {messages.map((m) => {
                    const isHidden = m.status === 'hidden'
                    const isMutedUser = mutedSet.has(m.userSub)
                    return (
                      <article key={m.id} className="border border-wharf-600 bg-wharf-950 p-4 transition-colors hover:border-wharf-500 sm:p-5">
                        <div className="flex flex-wrap items-center gap-3">
                          <Avatar src={m.avatar} name={m.nickname} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-salt-100">{m.nickname}</span>
                              <span className="font-mono text-xs text-salt-500">#{m.id}</span>
                              <span
                                className={`border px-1.5 py-0.5 text-[11px] ${
                                  isHidden ? 'border-slate-500/40 text-slate-400' : 'border-emerald-500/40 text-emerald-300'
                                }`}
                              >
                                {isHidden ? '已隐藏' : '显示中'}
                              </span>
                              {isMutedUser && (
                                <span className="inline-flex items-center gap-1 border border-red-500/40 bg-red-500/10 px-1.5 py-0.5 text-[11px] text-red-300">
                                  <Ban className="size-3" /> 已禁言
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-salt-500">{formatTime(m.createdAt)}</div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() => void copyText(m.userSub, '用户 sub')}
                              className="inline-flex items-center gap-1 border border-wharf-700 bg-wharf-900 px-2 py-1 font-mono text-[11px] text-salt-300 hover:border-amber-500/40 hover:text-amber-300"
                              title={`点击复制完整 sub：${m.userSub}`}
                            >
                              sub: {m.userSub.slice(0, 8)}…
                              <Copy className="size-3" />
                            </button>
                            {m.ipHash && (
                              <button
                                type="button"
                                onClick={() => void copyText(m.ipHash || '', 'IP 指纹哈希')}
                                className="inline-flex items-center gap-1 border border-wharf-700 bg-wharf-900 px-2 py-1 font-mono text-[11px] text-salt-300 hover:border-amber-500/40 hover:text-amber-300"
                                title={`IP 加盐哈希（用于识别同人换号）：${m.ipHash}`}
                              >
                                IP: {m.ipHash.slice(0, 8)}…
                                <Copy className="size-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-salt-100">{m.content}</p>

                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-wharf-800 pt-3">
                          <button
                            type="button"
                            disabled={actionBusy === m.id}
                            onClick={() => void changeStatus(m, isHidden ? 'visible' : 'hidden')}
                            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs transition-colors disabled:opacity-50 ${
                              isHidden
                                ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                                : 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10'
                            }`}
                          >
                            {isHidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                            {isHidden ? '恢复显示' : '隐藏留言'}
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy === `mute:${m.userSub}` || actionBusy === `unmute:${m.userSub}`}
                            onClick={() => {
                              if (isMutedUser) void unmute(m.userSub)
                              else {
                                setMuteTarget({ userSub: m.userSub, nickname: m.nickname })
                                setMuteReason('')
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs transition-colors disabled:opacity-50 ${
                              isMutedUser
                                ? 'border-sky-500/40 text-sky-300 hover:bg-sky-500/10'
                                : 'border-orange-500/40 text-orange-300 hover:bg-orange-500/10'
                            }`}
                          >
                            {isMutedUser ? <Volume2 className="size-3.5" /> : <Ban className="size-3.5" />}
                            {isMutedUser ? '解除禁言' : '禁言该用户'}
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy === m.id}
                            onClick={() => setDeleteTarget(m)}
                            className="ml-auto inline-flex items-center gap-1.5 border border-red-500/30 px-3 py-1.5 text-xs text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                            彻底删除
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}

              {/* 分页 */}
              <div className="flex flex-wrap items-center justify-between gap-3 border border-wharf-700 bg-wharf-950 px-4 py-3 text-xs text-salt-300">
                <span>
                  当前条件下共 <span className="font-num text-salt-100">{total}</span> 条 · 第{' '}
                  <span className="font-num text-salt-100">{page}</span> / {pages} 页
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 border border-wharf-600 px-2.5 py-1.5 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" /> 上一页
                  </button>
                  <button
                    type="button"
                    disabled={page >= pages || loading}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 border border-wharf-600 px-2.5 py-1.5 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-40"
                  >
                    下一页 <ChevronRight className="size-3.5" />
                  </button>
                  <form
                    className="flex items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const v = Number(jumpPageInput.current?.value || 1)
                      if (Number.isFinite(v) && v >= 1) setPage(Math.min(pages, Math.floor(v)))
                      if (jumpPageInput.current) jumpPageInput.current.value = ''
                    }}
                  >
                    <input
                      ref={jumpPageInput}
                      type="number"
                      min={1}
                      max={pages}
                      placeholder="页码"
                      aria-label="跳转页码"
                      className="w-16 border border-wharf-600 bg-wharf-900 px-2 py-1 text-center text-salt-100 outline-none focus:border-amber-500"
                    />
                    <button type="submit" className="border border-wharf-600 px-2 py-1 hover:border-amber-500/50">
                      跳转
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            /* 禁言名单 */
            <div className="space-y-5">
              <form onSubmit={submitMute} className="border border-wharf-600 bg-wharf-950 p-5">
                <h3 className="text-sm font-medium text-salt-100">手动添加禁言（可提前禁言未发过言的用户）</h3>
                <div className="mt-3 grid gap-2.5 md:grid-cols-[1.2fr_1.6fr_auto]">
                  <input
                    type="text"
                    value={manualSub}
                    onChange={(e) => setManualSub(e.target.value)}
                    placeholder="用户 sub（必填，可从留言的 sub 标签复制）"
                    maxLength={128}
                    className="border border-wharf-600 bg-wharf-900 px-3 py-2 font-mono text-xs text-salt-100 outline-none placeholder:font-sans placeholder:text-salt-500 focus:border-amber-500"
                  />
                  <input
                    type="text"
                    value={manualReason}
                    onChange={(e) => setManualReason(e.target.value)}
                    placeholder="禁言原因（选填，最多 200 字）"
                    maxLength={200}
                    className="border border-wharf-600 bg-wharf-900 px-3 py-2 text-xs text-salt-100 outline-none placeholder:text-salt-500 focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!manualSub.trim() || Boolean(actionBusy)}
                    className="inline-flex items-center justify-center gap-1.5 border border-orange-500/50 bg-orange-500/10 px-4 py-2 text-xs text-orange-200 hover:bg-orange-500/20 disabled:opacity-50"
                  >
                    <Ban className="size-3.5" /> 添加禁言
                  </button>
                </div>
                <p className="mt-2.5 text-xs text-salt-500">仅限制该 FurID 用户在留言板发言，不会封禁其 FurID 账号或其它社区服务。</p>
              </form>

              {mutes.length === 0 ? (
                <div className="border border-wharf-700 bg-wharf-950 py-14 text-center text-sm text-salt-300">当前禁言名单为空</div>
              ) : (
                <div className="divide-y divide-wharf-700 border border-wharf-600 bg-wharf-950">
                  {mutes.map((m) => (
                    <div key={m.userSub} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => void copyText(m.userSub, '用户 sub')}
                          className="inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-salt-100 hover:text-amber-300"
                          title="点击复制完整 sub"
                        >
                          <span className="truncate">{m.userSub}</span>
                          <Copy className="size-3 shrink-0" />
                        </button>
                        <div className="mt-1 text-xs text-salt-300">原因：{m.reason || '未填写'}</div>
                        <div className="mt-0.5 text-[11px] text-salt-500">禁言时间：{formatTime(m.createdAt)}</div>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy === `unmute:${m.userSub}`}
                        onClick={() => void unmute(m.userSub)}
                        className="inline-flex self-start items-center gap-1.5 border border-sky-500/40 px-3 py-1.5 text-xs text-sky-300 hover:bg-sky-500/10 disabled:opacity-50 sm:self-auto"
                      >
                        <Volume2 className="size-3.5" /> 解除禁言
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 彻底删除二次确认弹窗 */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !actionBusy && setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gb-del-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md border border-red-500/40 bg-wharf-950 p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-red-300">
              <AlertTriangle className="size-5" />
              <h3 id="gb-del-title" className="sign-title text-xl">彻底删除留言？</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-salt-300">
              将从数据库中永久移除 <span className="text-salt-100">{deleteTarget.nickname}</span> 的这条留言，<strong className="text-red-300">无法恢复</strong>。如果只是暂时不想让它展示，建议用「隐藏留言」。
            </p>
            <div className="mt-3 max-h-28 overflow-y-auto whitespace-pre-wrap break-words border border-wharf-700 bg-wharf-900 p-3 text-xs text-salt-300">
              {deleteTarget.content}
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => setDeleteTarget(null)}
                className="border border-wharf-600 px-4 py-2 text-sm text-salt-300 hover:text-salt-100"
              >
                取消
              </button>
              <button
                type="button"
                autoFocus
                disabled={actionBusy !== null}
                onClick={() => void confirmDelete()}
                className="inline-flex items-center gap-1.5 border border-red-500 bg-red-500/20 px-4 py-2 text-sm text-red-100 hover:bg-red-500/30 disabled:opacity-50"
              >
                {actionBusy !== null ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                确认彻底删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 禁言原因弹窗 */}
      {muteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setMuteTarget(null)}
        >
          <form
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => void submitMute(e)}
            className="w-full max-w-md border border-wharf-600 bg-wharf-950 p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-orange-300">
              <Ban className="size-5" />
              <h3 className="sign-title text-xl">禁言该用户</h3>
            </div>
            <p className="mt-2 text-sm text-salt-300">
              用户：<span className="text-salt-100">{muteTarget.nickname || '未知昵称'}</span>
            </p>
            <p className="break-all font-mono text-xs text-salt-500">{muteTarget.userSub}</p>
            <label htmlFor="gb-mute-reason" className="mt-4 block text-xs text-salt-300">禁言原因（内部记录用）</label>
            <input
              id="gb-mute-reason"
              type="text"
              value={muteReason}
              onChange={(e) => setMuteReason(e.target.value)}
              placeholder="例如：发布广告 / 恶意刷屏"
              maxLength={200}
              autoFocus
              className="mt-1.5 w-full border border-wharf-600 bg-wharf-900 px-3 py-2 text-sm text-salt-100 outline-none focus:border-amber-500"
            />
            <div className="mt-5 flex justify-end gap-2.5">
              <button type="button" onClick={() => setMuteTarget(null)} className="border border-wharf-600 px-4 py-2 text-sm text-salt-300 hover:text-salt-100">
                取消
              </button>
              <button
                type="submit"
                disabled={actionBusy !== null}
                className="inline-flex items-center gap-1.5 border border-orange-500/60 bg-orange-500/20 px-4 py-2 text-sm text-orange-100 hover:bg-orange-500/30 disabled:opacity-50"
              >
                <Ban className="size-4" /> 确认禁言
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast 通知 */}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 border px-4 py-3 text-sm shadow-xl backdrop-blur ${
              t.kind === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100'
                : t.kind === 'error'
                  ? 'border-red-500/40 bg-red-950/90 text-red-100'
                  : 'border-amber-500/40 bg-wharf-900/95 text-salt-100'
            }`}
          >
            {t.kind === 'success' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" />
            ) : t.kind === 'error' ? (
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" />
            ) : (
              <MessageSquare className="mt-0.5 size-4 shrink-0 text-amber-300" />
            )}
            <span className="break-words leading-snug">{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
