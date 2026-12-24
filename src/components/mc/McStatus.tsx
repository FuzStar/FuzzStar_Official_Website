import { useEffect, useState } from 'react'
import { mc, type McServer } from '@/content'

export interface StatusInfo {
  state: 'loading' | 'online' | 'offline'
  players?: string
  onlineCount?: number
  maxPlayers?: number
  ping?: number
  sample?: { name: string }[]
}

const emptyStatus: StatusInfo = { state: 'loading' }

async function fetchJson(url: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(String(res.status))
    return (await res.json()) as Record<string, unknown>
  } finally {
    clearTimeout(timer)
  }
}

function toStatus(data: Record<string, unknown>): StatusInfo {
  if (!data.online) return { state: 'offline' }
  const players = (data.players ?? {}) as {
    online?: number
    max?: number
    sample?: { name?: string; nickname?: string }[]
    list?: { name?: string; nickname?: string }[]
  }
  const onlineCount = Number(players.online ?? 0)
  const maxPlayers = Number(players.max ?? 0)
  const rawSample = players.sample || players.list || []
  const sample = rawSample
    .map((p) => ({ name: String(p.name ?? p.nickname ?? '').trim() }))
    .filter((p) => p.name.length > 0 && p.name.length <= 24)
    .slice(0, 40)
  return {
    state: 'online',
    onlineCount,
    maxPlayers,
    players: `${onlineCount} / ${maxPlayers}`,
    ping: typeof data.ping === 'number' ? Math.round(data.ping) : undefined,
    sample,
  }
}

async function queryServer(q: { host: string; port: number; type: 'java' | 'bedrock' }): Promise<StatusInfo> {
  const { apiBase } = mc.config.status
  try {
    const suffix = q.type === 'bedrock' ? ':bedrock' : ''
    const data = await fetchJson(`${apiBase}/direct/${q.host}:${q.port}${suffix}`)
    return toStatus(data)
  } catch {
    try {
      const target = q.type === 'bedrock' ? `${q.host}:${q.port}` : q.host
      const data = await fetchJson(`https://api.mcstatus.io/v2/status/${q.type}/${target}`)
      return toStatus(data)
    } catch {
      return { state: 'offline' }
    }
  }
}

let inflight: Promise<Record<string, StatusInfo>> | null = null

function fetchAllStatuses() {
  if (inflight) return inflight
  inflight = (async () => {
    const entries = await Promise.all(
      mc.servers.map(async (server) => {
        const q = mc.config.status.queries[server.id]
        if (!q) return [server.id, { state: 'offline' } as StatusInfo] as const
        return [server.id, await queryServer(q)] as const
      }),
    )
    return Object.fromEntries(entries)
  })().finally(() => {
    inflight = null
  })
  return inflight
}

export function useMcStatus() {
  const [statuses, setStatuses] = useState<Record<string, StatusInfo>>({})

  useEffect(() => {
    if (!mc.config.status.enabled) return
    let alive = true

    const checkAll = async () => {
      if (document.hidden) return
      const next = await fetchAllStatuses()
      if (alive) setStatuses(next)
    }

    void checkAll()
    const timer = setInterval(checkAll, 60000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  return (id: string) => statuses[id] ?? emptyStatus
}

export function McStatusDot({ state }: { state: StatusInfo['state'] }) {
  return (
    <span
      className={`inline-block size-1.5 shrink-0 rounded-full ${
        state === 'online' ? 'bg-amber-400' : state === 'offline' ? 'bg-rust-500' : 'bg-wharf-400'
      }`}
    />
  )
}

export function OnlinePlayers({ statusOf }: { statusOf: (id: string) => StatusInfo }) {
  const names: string[] = []
  for (const server of mc.servers) {
    for (const p of statusOf(server.id).sample ?? []) {
      if (!names.includes(p.name)) names.push(p.name)
    }
  }
  return (
    <div className="mt-4 border-t border-wharf-600 pt-4">
      <div className="font-num text-[10px] font-semibold tracking-wider text-amber-400">此刻在线 · NOW ONLINE</div>
      {names.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {names.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 border border-wharf-600 bg-wharf-900 px-2 py-1 text-xs text-salt-100"
            >
              <img
                src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/16`}
                alt=""
                width={16}
                height={16}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="size-4"
              />
              {name}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-salt-500">此刻没人在线，港口静悄悄。</p>
      )}
    </div>
  )
}

export function McStatusPanel() {
  const statusOf = useMcStatus()
  return (
    <div className="ticket p-5">
      <div className="sign-kicker">今晚的星港</div>
      <div className="mt-3 divide-y divide-wharf-600">
        {mc.servers.map((server: McServer) => {
          const s = statusOf(server.id)
          return (
            <div key={server.id} className="flex items-center justify-between gap-4 py-3 last:pb-0">
              <div className="min-w-0">
                <div className="truncate text-sm text-salt-50">{server.name}</div>
                <div className="font-mono text-xs text-salt-500">{server.address}</div>
              </div>
              <div className="shrink-0 text-right">
                <span className="inline-flex items-center gap-1.5 text-xs text-salt-300">
                  <McStatusDot state={s.state} />
                  {s.state === 'online' ? '在线' : s.state === 'offline' ? '未响应' : '查询中'}
                </span>
                {s.players && (
                  <div className="mt-0.5 font-mono text-xs text-salt-500 tabular-nums">
                    {s.players}
                    {s.ping !== undefined && ` · ${s.ping}ms`}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <OnlinePlayers statusOf={statusOf} />
      <p className="mt-3 text-xs text-salt-500">数据来自星港测速节点与公共查询服务，每分钟自动刷新。</p>
    </div>
  )
}
