import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { Reveal } from '@/components/Reveal'
import { McStatusDot, useMcStatus } from '@/components/mc/McStatus'
import { mc } from '@/content'

export function ServerShowcase() {
  const statusOf = useMcStatus()

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {mc.servers.map((server, i) => {
        const st = statusOf(server.id)
        return (
          <Reveal key={server.id} delay={i * 0.06} className="h-full">
            <Link
              to="/minecraft"
              className="ticket group flex h-full flex-col overflow-hidden transition-colors hover:border-amber-500/60"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-wharf-950">
                {server.image && (
                  <img
                    src={server.image}
                    alt={server.imageAlt || server.name}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute top-3 left-3 border border-amber-500/40 bg-wharf-950/85 px-2 py-0.5 font-num text-[10px] tracking-wider text-amber-300 backdrop-blur-sm">
                  {server.badge}
                </span>
                <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2 text-xs text-salt-200">
                  <span className="text-salt-300">{server.nickname}</span>
                  <span className="inline-flex items-center gap-1.5 bg-black/45 px-2 py-0.5 font-num text-[11px] backdrop-blur-sm">
                    <McStatusDot state={st.state} />
                    {st.state === 'online' ? `${st.onlineCount ?? 0} 人在线` : st.state === 'offline' ? '未响应' : '查询中'}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="sign-title text-xl transition-colors group-hover:text-amber-300">{server.name}</h3>
                  <ArrowUpRight className="mt-1 size-4 shrink-0 text-salt-500 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-300" />
                </div>
                <p className="mt-1.5 text-xs text-amber-300/90">{server.tagline}</p>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-salt-300">{server.description}</p>
                <div className="mt-auto flex items-center justify-between border-t border-wharf-600 pt-4 text-xs text-salt-500">
                  <span className="font-num">{server.address}</span>
                  <span className="text-amber-300">进港看看 →</span>
                </div>
              </div>
            </Link>
          </Reveal>
        )
      })}
    </div>
  )
}
