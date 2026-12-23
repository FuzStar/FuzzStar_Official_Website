import { ArrowLeft, ArrowRight, ArrowUpRight, RefreshCw, Search, ShieldAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Reveal } from '@/components/Reveal'
import { ShareLinkButton } from '@/components/Bits'
import { mc } from '@/content'

interface BanRecord {
  uuid: string
  name: string | null
  type: string
  duration: string
  reason: string
  banned_by: string | null
  time: number
  until: number | null
  active: boolean
  expired?: boolean
  removed_by: string | null
  server: string | null
}

interface BanStats {
  active_bans: number
  lifted_bans: number
  active_mutes: number
  active_warnings: number
  kicks: number
}

type StatusFilter = 'active' | 'all' | 'lifted'
type ListState = 'loading' | 'ok' | 'error'
type CheckState = 'idle' | 'loading' | 'done' | 'error'

const PAGE_SIZE = 10
const REFRESH_MS = 30_000
const NAME_RE = /^[0-9A-Za-z_]{2,16}$/
const RECENT_KEY = 'fz-ban-recent-players'

function readRecentPlayers(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string').slice(0, 6) : []
  } catch {
    return []
  }
}

function pushRecentPlayer(name: string): string[] {
  const next = [name, ...readRecentPlayers().filter((item) => item.toLowerCase() !== name.toLowerCase())].slice(0, 6)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // 忽略本地存储不可用的情况
  }
  return next
}

const typeLabel: Record<string, string> = {
  PERMANENT_BAN: '永久封禁',
  TEMP_BAN: '限时封禁',
}

const statusTabs: { key: StatusFilter; label: string }[] = [
  { key: 'active', label: '生效中' },
  { key: 'all', label: '全部记录' },
  { key: 'lifted', label: '已解除 / 到期' },
]

function apiBase() {
  return mc.config.banApi.base.replace(/\/$/, '')
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || (res.status === 429 ? '查询太频繁，稍后再试' : `接口返回 ${res.status}`))
  }
  return data
}

function formatTime(ms: number) {
  return new Date(ms).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })
}

function statusBadge(ban: BanRecord) {
  if (ban.active) return { text: typeLabel[ban.type] ?? ban.type, cls: 'bg-rust-500/20 text-rust-400 border-rust-500/50' }
  if (ban.expired) return { text: '已到期', cls: 'border-wharf-500 text-salt-300' }
  return { text: '已解除', cls: 'border-wharf-500 text-salt-300' }
}

function BanCard({ ban }: { ban: BanRecord }) {
  const badge = statusBadge(ban)
  return (
    <article className="ticket px-5 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="sign-title text-lg text-salt-50">{ban.name || '未知玩家'}</span>
          <span className={`rounded-sm border px-2 py-0.5 text-xs ${badge.cls}`}>{badge.text}</span>
          {ban.duration !== '永久' && (
            <span className="rounded-sm border border-wharf-500 px-2 py-0.5 font-num text-xs text-salt-300">
              {ban.duration}
            </span>
          )}
          {ban.server && <span className="font-num text-xs text-salt-500">{ban.server}</span>}
        </div>
        <time className="font-num text-xs text-salt-500 tabular-nums">{formatTime(ban.time)}</time>
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-salt-300">{ban.reason || '未填写原因'}</p>
      <p className="mt-2 font-num text-xs text-salt-500">
        处理人：{ban.banned_by || '—'}
        {ban.removed_by ? ` · 解除人：${ban.removed_by}` : ''}
        {ban.until ? ` · 到期：${formatTime(ban.until)}` : ''}
      </p>
    </article>
  )
}

export function McBans() {
  const [stats, setStats] = useState<BanStats | null>(null)
  const [bans, setBans] = useState<BanRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<StatusFilter>('active')
  const [listState, setListState] = useState<ListState>('loading')
  const [listError, setListError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const [searchParams, setSearchParams] = useSearchParams()
  const playerParam = searchParams.get('player') || ''
  const [playerName, setPlayerName] = useState(playerParam)
  const [checkedName, setCheckedName] = useState('')
  const [checkResult, setCheckResult] = useState<BanRecord[] | null>(null)
  const [checkState, setCheckState] = useState<CheckState>('idle')
  const [checkError, setCheckError] = useState('')
  const [recentPlayers, setRecentPlayers] = useState<string[]>(readRecentPlayers)
  const checkSeq = useRef(0)
  const lastRanParam = useRef<string | null>(null)

  const runCheck = useCallback(async (rawName: string) => {
    const name = rawName.trim()
    if (!NAME_RE.test(name)) {
      setCheckError('玩家名需为 2–16 位字母、数字或下划线')
      setCheckState('error')
      setCheckResult(null)
      return
    }
    const seq = ++checkSeq.current
    setCheckState('loading')
    setCheckError('')
    setCheckedName(name)
    try {
      const data = await fetchJson<{ bans: BanRecord[] }>(
        `${apiBase()}/api/bans/check/${encodeURIComponent(name)}`,
      )
      if (seq !== checkSeq.current) return
      setCheckResult(data.bans ?? [])
      setCheckState('done')
      setRecentPlayers(pushRecentPlayer(name))
    } catch (err) {
      if (seq !== checkSeq.current) return
      setCheckError(err instanceof Error ? err.message : '查询失败，请稍后再试')
      setCheckState('error')
    }
  }, [])

  const submitCheck = (rawName: string) => {
    const name = rawName.trim()
    setPlayerName(name)
    if (!NAME_RE.test(name)) {
      void runCheck(name)
      return
    }
    if (playerParam === name) {
      lastRanParam.current = name
      void runCheck(name)
    } else {
      setSearchParams({ player: name })
    }
  }

  useEffect(() => {
    if (playerParam && NAME_RE.test(playerParam) && lastRanParam.current !== playerParam) {
      lastRanParam.current = playerParam
      setPlayerName(playerParam)
      void runCheck(playerParam)
      document.getElementById('player-check')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [playerParam, runCheck])

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchJson<BanStats>(`${apiBase()}/api/bans/stats`)
      setStats(data)
    } catch {
      setStats(null)
    }
  }, [])

  const loadList = useCallback(async (targetPage: number, targetStatus: StatusFilter, silent = false) => {
    if (!silent) setListState('loading')
    try {
      const data = await fetchJson<{ page: number; total: number; bans: BanRecord[] }>(
        `${apiBase()}/api/bans?page=${targetPage}&limit=${PAGE_SIZE}&status=${targetStatus}`,
      )
      setBans(data.bans ?? [])
      setTotal(data.total ?? 0)
      setPage(data.page ?? targetPage)
      setListState('ok')
      setLastUpdated(new Date())
    } catch (err) {
      if (!silent) {
        setListError(err instanceof Error ? err.message : '暂时连不上公示接口')
        setListState('error')
      }
    }
  }, [])

  useEffect(() => {
    setPage(1)
    loadStats()
    loadList(1, status)
    const timer = setInterval(() => {
      loadStats()
      loadList(page, status, true)
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [status, loadList, loadStats]) // eslint-disable-line react-hooks/exhaustive-deps

  const refreshNow = () => {
    loadStats()
    loadList(page, status)
  }


  const statCards = [
    { label: '生效中封禁', value: stats?.active_bans, highlight: true },
    { label: '已解除封禁', value: stats?.lifted_bans },
    { label: '生效中禁言', value: stats?.active_mutes },
    { label: '警告记录', value: stats?.active_warnings },
  ]

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <>
      <BerthHero code="05+" label="BAN LEDGER · LITEBANS" title="封禁公示" subtitle="处罚记录直接读自服务器处罚数据库，原因、期限与处理人全部公开。对处罚有异议请到 QQ 群找管理组申诉。" />

      <div className="wharf-wide py-14 sm:py-20">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((card, i) => (
            <Reveal key={card.label} delay={i * 0.05}>
              <div className={`ticket h-full p-5 sm:p-6 ${card.highlight ? 'border-l-2 border-l-rust-500' : ''}`}>
                <div className="sign-kicker">{card.label}</div>
                <div
                  className={`sign-title mt-3 text-4xl tabular-nums sm:text-5xl ${
                    card.highlight && (card.value ?? 0) > 0 ? 'text-rust-400' : 'text-salt-50'
                  }`}
                >
                  {card.value ?? '—'}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-wharf-600 pb-5">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="处罚状态筛选">
              {statusTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={status === tab.key}
                  onClick={() => setStatus(tab.key)}
                  className={`border px-4 py-2 text-sm transition-colors ${
                    status === tab.key
                      ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                      : 'border-wharf-600 text-salt-300 hover:border-wharf-400 hover:text-salt-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 text-xs text-salt-500">
              <span>
                {lastUpdated
                  ? `最后更新 ${lastUpdated.toLocaleTimeString('zh-CN', { hour12: false })} · ${REFRESH_MS / 1000} 秒自动刷新`
                  : `每 ${REFRESH_MS / 1000} 秒自动刷新`}
              </span>
              <button
                type="button"
                onClick={refreshNow}
                disabled={listState === 'loading'}
                className="inline-flex items-center gap-1.5 border border-wharf-500 px-3 py-1.5 text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300 disabled:opacity-50"
              >
                <RefreshCw className={`size-3.5 ${listState === 'loading' ? 'animate-spin' : ''}`} />
                刷新
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {listState === 'loading' && (
              <div className="ticket px-6 py-12 text-center text-sm text-salt-500">正在拉取处罚记录……</div>
            )}

            {listState === 'error' && (
              <div className="ticket border-l-2 border-l-rust-500 px-6 py-8">
                <div className="flex items-center gap-2 font-medium text-salt-50">
                  <ShieldAlert className="size-4 text-rust-400" />
                  公示数据暂时没拉下来
                </div>
                <p className="mt-2 text-sm text-salt-500">{listError || '请稍后再试，或稍候手动刷新。'}</p>
                <button
                  type="button"
                  onClick={refreshNow}
                  className="mt-4 border border-amber-500/60 px-4 py-1.5 text-xs text-amber-300 hover:bg-amber-500/10"
                >
                  重新拉取
                </button>
              </div>
            )}

            {listState === 'ok' && bans.length === 0 && (
              <div className="ticket px-6 py-12 text-center">
                <p className="sign-title text-xl text-salt-100">
                  {status === 'active' ? '星港目前风平浪静' : '这一栏暂时没有记录'}
                </p>
                <p className="mt-2 text-sm text-salt-500">
                  {status === 'active' ? '没有正在生效的封禁。' : '换个筛选条件看看其他处罚记录。'}
                </p>
              </div>
            )}

            {listState === 'ok' &&
              bans.map((ban, i) => (
                <Reveal key={`${ban.uuid}-${ban.time}`} delay={Math.min(i * 0.03, 0.2)}>
                  <BanCard ban={ban} />
                </Reveal>
              ))}
          </div>

          {listState === 'ok' && total > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm">
              <span className="font-num text-xs text-salt-500 tabular-nums">
                共 {total} 条 · 第 {page} / {totalPages} 页
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => loadList(page - 1, status)}
                  className="inline-flex items-center gap-1.5 border border-wharf-500 px-3 py-1.5 text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300 disabled:opacity-40 disabled:hover:border-wharf-500 disabled:hover:text-salt-300"
                >
                  <ArrowLeft className="size-3.5" /> 上一页
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => loadList(page + 1, status)}
                  className="inline-flex items-center gap-1.5 border border-wharf-500 px-3 py-1.5 text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300 disabled:opacity-40 disabled:hover:border-wharf-500 disabled:hover:text-salt-300"
                >
                  下一页 <ArrowRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        <section id="player-check" className="mt-16 max-w-3xl scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="sign-kicker">PLAYER CHECK</div>
              <h2 className="sign-title mt-2 text-2xl">查询玩家处罚记录</h2>
            </div>
            {(checkedName || checkState !== 'idle') && (
              <ShareLinkButton
                label="复制查询链接"
                url={`${window.location.origin}/minecraft/bans?player=${encodeURIComponent(checkedName || playerName.trim())}`}
              />
            )}
          </div>
          <form
            className="mt-5 flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault()
              submitCheck(playerName)
            }}
          >
            <label className="relative flex-1">
              <span className="sr-only">玩家名</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-salt-500" />
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="输入 Java 版玩家名，如 Notch"
                maxLength={16}
                autoComplete="off"
                className="w-full border border-wharf-500 bg-wharf-900 py-2.5 pl-10 pr-4 font-num text-sm text-salt-50 placeholder:text-salt-500 focus:border-amber-500 focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={checkState === 'loading'}
              className="bg-amber-500 px-6 py-2.5 text-sm font-semibold text-wharf-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
            >
              {checkState === 'loading' ? '查询中……' : '查询'}
            </button>
          </form>

          {recentPlayers.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-salt-500">最近查询：</span>
              {recentPlayers.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => submitCheck(name)}
                  className="border border-wharf-600 px-2 py-0.5 font-num text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
                >
                  {name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(RECENT_KEY)
                  } catch {
                    // 忽略本地存储不可用的情况
                  }
                  setRecentPlayers([])
                }}
                className="ml-1 text-salt-500 underline-offset-2 hover:text-amber-300 hover:underline"
              >
                清空
              </button>
            </div>
          )}

          {checkState === 'error' && (
            <p className="mt-4 border-l-2 border-rust-500 pl-4 text-sm text-rust-400">{checkError}</p>
          )}

          {checkState === 'done' && checkResult && (
            <div className="mt-5 space-y-3">
              {checkResult.length === 0 ? (
                <p className="ticket px-5 py-4 text-sm text-salt-300">
                  <span className="font-num font-semibold text-salt-50">{checkedName}</span>{' '}
                  没有封禁记录，档案干净。
                </p>
              ) : (
                checkResult.map((ban) => <BanCard key={`${ban.uuid}-${ban.time}`} ban={ban} />)
              )}
            </div>
          )}
        </section>

        <p className="mt-14 text-xs text-salt-500">
          规则与处理标准见{' '}
          <Link to="/minecraft/rules" className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-400">
            服务器规则 <ArrowUpRight className="size-3.5" />
          </Link>
        </p>
      </div>
    </>
  )
}
