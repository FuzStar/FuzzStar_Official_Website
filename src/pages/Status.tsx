import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { OnlinePlayers, useMcStatus } from '@/components/mc/McStatus'
import { eggs, mc } from '@/content'

type ProbeState = 'checking' | 'up' | 'down' | 'limited'

interface ServiceStatus {
  state: ProbeState
  latency?: number
  note?: string
}

interface ServiceDef {
  id: string
  name: string
  desc: string
  /** 可跨域读取 JSON 的地址，拿得到最准确的结果 */
  corsUrl?: string
  /** 只探测可达性（no-cors），拿不到内容但能判断网络通不通 */
  opaqueUrl?: string
  /** 同源服务，页面能打开就代表在线 */
  sameOrigin?: boolean
}

const SERVICES: ServiceDef[] = [
  { id: 'web', name: '官网主站', desc: 'fuzstar.org · 你现在就在这', sameOrigin: true },
  {
    id: 'boardapi',
    name: '夜港留言簿',
    desc: 'boardapi.fuzstar.org · 留言与登录服务',
    corsUrl: 'https://boardapi.fuzstar.org/api/health',
    opaqueUrl: 'https://boardapi.fuzstar.org/api/health',
  },
  {
    id: 'furid',
    name: 'FurID 统一身份',
    desc: 'id.fuzstar.org · 社区账号系统',
    opaqueUrl: 'https://id.fuzstar.org/.well-known/openid-configuration',
  },
  {
    id: 'storage',
    name: '对象存储',
    desc: 's3api.fuzstar.org · 头像与静态资源',
    opaqueUrl: 'https://s3api.fuzstar.org/furid/',
  },
]

const STATE_LABEL: Record<ProbeState, string> = {
  checking: '检测中',
  up: '在线',
  down: '无响应',
  limited: '受限',
}

const STATE_DOT: Record<ProbeState, string> = {
  checking: 'bg-wharf-400 animate-pulse',
  up: 'bg-emerald-400',
  down: 'bg-rust-500',
  limited: 'bg-amber-400',
}

async function probe(service: ServiceDef): Promise<ServiceStatus> {
  const started = performance.now()
  const timeout = (ms: number) => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(), ms)
    return controller.signal
  }
  if (service.sameOrigin) {
    return { state: 'up', latency: 0, note: '同源' }
  }
  if (service.corsUrl) {
    try {
      const res = await fetch(service.corsUrl, { cache: 'no-store', signal: timeout(8000) })
      if (!res.ok) throw new Error(String(res.status))
      await res.json()
      return { state: 'up', latency: Math.round(performance.now() - started) }
    } catch {
      // 跨域被拦不代表服务挂了，降级为纯可达性探测
    }
  }
  if (service.opaqueUrl) {
    try {
      await fetch(service.opaqueUrl, { mode: 'no-cors', cache: 'no-store', signal: timeout(8000) })
      const latency = Math.round(performance.now() - started)
      return {
        state: service.corsUrl ? 'limited' : 'up',
        latency,
        note: service.corsUrl ? '可达，跨域无法读取详情' : '可达',
      }
    } catch {
      return { state: 'down', note: '网络无响应' }
    }
  }
  return { state: 'limited', note: '缺少探测地址' }
}

export function StatusPage() {
  const statusOfServer = useMcStatus()
  const [statuses, setStatuses] = useState<Record<string, ServiceStatus>>({})
  const [checkedAt, setCheckedAt] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const checkAll = useCallback(async () => {
    setRefreshing(true)
    const entries = await Promise.all(
      SERVICES.map(async (service) => [service.id, await probe(service)] as const),
    )
    setStatuses(Object.fromEntries(entries))
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    setCheckedAt(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    void checkAll()
    const timer = setInterval(() => {
      if (!document.hidden) void checkAll()
    }, 60000)
    return () => clearInterval(timer)
  }, [checkAll])

  // 彩蛋：连点官网那颗绿灯 5 下
  const lightClicks = useRef({ count: 0, last: 0 })
  const pokeLight = () => {
    if (!eggs.light) return
    const now = performance.now()
    const slot = lightClicks.current
    if (now - slot.last > 2000) slot.count = 0
    slot.last = now
    slot.count += 1
    if (slot.count >= 5) {
      slot.count = 0
      window.dispatchEvent(new CustomEvent('fz-egg', { detail: eggs.light }))
    }
  }

  return (
    <div className="pb-20">
      <BerthHero
        code="10"
        label="状态"
        title="服务状态"
        subtitle="星港各服务的实时状况，每 60 秒自动检测一次。服务异常时管理组会在 QQ 群和新闻页同步通知。"
      />

      <div className="bg-wharf-900 pb-20">
        <div className="mx-auto max-w-4xl px-5 pt-12 sm:px-8">
          <div className="flex items-center gap-4">
            <h2 className="sign-kicker shrink-0">基础设施</h2>
            <span className="h-px flex-1 bg-wharf-600" />
            <span className="font-num text-xs text-salt-300 tabular-nums">
              {checkedAt ? `最后检测 ${checkedAt}` : '正在检测…'}
            </span>
            <button
              type="button"
              onClick={() => void checkAll()}
              disabled={refreshing}
              aria-label="立即检测"
              className="inline-flex items-center gap-1.5 border border-wharf-600 bg-wharf-800 px-2.5 py-1 text-xs text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300 disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">立即检测</span>
            </button>
          </div>

          <div className="mt-6 space-y-3">
            {SERVICES.map((service) => {
              const s = statuses[service.id] || { state: 'checking' as ProbeState }
              return (
                <div key={service.id} className="ticket flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div
                    className="flex min-w-0 items-center gap-3.5"
                    onClick={service.id === 'web' ? pokeLight : undefined}
                  >
                    <span
                      className={`size-2.5 shrink-0 rounded-full ${STATE_DOT[s.state]} ${service.id === 'web' ? 'cursor-default' : ''}`}
                    />
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-medium text-salt-50">{service.name}</h3>
                      <p className="mt-0.5 truncate text-xs text-salt-300">{service.desc}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {s.note && <span className="text-xs text-salt-300">{s.note}</span>}
                    {typeof s.latency === 'number' && s.state !== 'down' && (
                      <span className="font-num text-xs text-salt-300 tabular-nums">{s.latency} ms</span>
                    )}
                    <span className="font-num text-xs tabular-nums text-salt-50">{STATE_LABEL[s.state]}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-14 flex items-center gap-4">
            <h2 className="sign-kicker shrink-0">星港 MC 服务器</h2>
            <span className="h-px flex-1 bg-wharf-600" />
            <span className="font-num text-xs text-salt-300 tabular-nums">{mc.config.name}</span>
          </div>

          <div className="mt-6 space-y-3">
            {mc.servers.map((server) => {
              const s = statusOfServer(server.id)
              const state: ProbeState = s.state === 'loading' ? 'checking' : s.state === 'online' ? 'up' : 'down'
              return (
                <div key={server.id} className="ticket flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className={`size-2.5 shrink-0 rounded-full ${STATE_DOT[state]}`} />
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-medium text-salt-50">
                        {server.name}
                        {server.nickname ? <span className="ml-2 text-xs font-normal text-salt-300">{server.nickname}</span> : null}
                      </h3>
                      <p className="mt-0.5 truncate font-num text-xs text-salt-300 tabular-nums">{server.address}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {s.state === 'online' && typeof s.ping === 'number' && (
                      <span className="font-num text-xs text-salt-300 tabular-nums">{s.ping} ms</span>
                    )}
                    <span className="font-num text-xs text-salt-300 tabular-nums">
                      {s.state === 'online' ? `玩家 ${s.players ?? '0'}` : s.state === 'offline' ? '未开机' : STATE_LABEL[state]}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="ticket mt-3 p-5">
            <OnlinePlayers statusOf={statusOfServer} />
          </div>

          <p className="mt-10 border-t border-wharf-700 pt-6 text-center text-xs text-salt-300">
            「受限」表示服务网络可达，但浏览器跨域策略不允许读取详细信息，不代表故障 · 服务异常请以 QQ 群通知为准
          </p>
        </div>
      </div>
    </div>
  )
}
