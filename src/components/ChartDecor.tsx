import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { friends, mc, members, notices, site } from '@/content'
import { CopyButton } from '@/components/Bits'
import { McStatusDot, useMcStatus } from '@/components/mc/McStatus'

export function Stamp({ lines = ['FUZZSTAR', 'HARBOR', 'EST. 2026'] }: { lines?: string[] }) {
  return (
    <span className="stamp" aria-hidden="true">
      <span>
        {lines.map((line, i) => (
          <span key={i} className="block">
            {line}
          </span>
        ))}
      </span>
    </span>
  )
}

export function ChartScale({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="chart-scale flex-1" />
      {label && <span className="font-num text-[11px] text-salt-500 tabular-nums">{label}</span>}
    </div>
  )
}

function useHarborClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export function TideGauge() {
  const now = useHarborClock()
  const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  const statusOf = useMcStatus()
  const primary = mc.servers[0]
  const mainStatus = statusOf(primary?.id ?? 'survival')
  const bedrockAddress = primary ? `${primary.address}${primary.bedrockPort ? `:${primary.bedrockPort}` : ''}` : ''

  const onlineValue =
    mainStatus.state === 'online'
      ? String(mainStatus.onlineCount ?? 0)
      : mainStatus.state === 'offline'
        ? '未响应'
        : '查询中'

  const cells = [
    { label: '当地时间', value: time, unit: '' },
    { label: '主线实时在线', value: onlineValue, unit: mainStatus.state === 'online' ? '人' : '' },
    { label: '在册船员', value: String(members.length), unit: '人' },
    { label: '靠岸记录', value: String(notices.length), unit: '篇' },
    { label: '友港', value: String(friends.length), unit: '位' },
  ]

  return (
    <div className="ticket ticket-perf px-6 py-7 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <div className="sign-kicker">HARBOR LOG / {site.org.name.toUpperCase()}</div>
          <p className="mt-2 font-num text-xs tracking-wide text-salt-500">
            暖绒星港 · {mc.config.name} · 实时船况每分钟刷新
          </p>
        </div>
        <Stamp />
      </div>
      <div className="mt-8">
        <ChartScale label="HARBOR SCALE" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-5">
        {cells.map((cell, i) => (
          <div key={cell.label} className={i === 0 ? '' : 'gauge-cell'}>
            <div className="font-num text-[11px] text-salt-500">{cell.label}</div>
            <div className="mt-2 font-num text-2xl font-semibold text-salt-50 tabular-nums">
              {cell.value}
              {cell.unit && <span className="ml-1 text-xs font-normal text-amber-400">{cell.unit}</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-col gap-4 border-t border-wharf-600 pt-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
          {mc.servers.map((server) => {
            const s = statusOf(server.id)
            return (
              <span key={server.id} className="inline-flex items-center gap-2 text-xs text-salt-300">
                <McStatusDot state={s.state} />
                <span>{server.name.split(' · ')[0]}</span>
                <span className="font-num text-salt-500 tabular-nums">
                  {s.state === 'online' ? `${s.onlineCount} 人在线` : s.state === 'offline' ? '未响应' : '…'}
                </span>
              </span>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {bedrockAddress && <CopyButton value={bedrockAddress} label={`复制基岩地址 ${bedrockAddress}`} />}
          <Link to="/minecraft" className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-400">
            进入方块世界 <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
