import { ArrowUpRight, Mail } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { CopyButton, Prose } from '@/components/Bits'
import { friends, site, type Friend } from '@/content'

function FriendCard({ friend }: { friend: Friend }) {
  return (
    <a
      href={friend.url}
      target="_blank"
      rel="noopener noreferrer"
      className="ticket group flex items-start gap-4 p-5"
    >
      {friend.logo && (
        <img src={friend.logo} alt="" loading="lazy" className="size-11 shrink-0 rounded-md border border-wharf-500 object-cover" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-base text-salt-50 transition-colors group-hover:text-amber-300">{friend.name}</h3>
          <ArrowUpRight className="size-3.5 text-salt-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-amber-300" />
        </div>
        {friend.description && <p className="mt-1.5 text-sm text-salt-300">{friend.description}</p>}
      </div>
    </a>
  )
}

export function Friends() {
  const origin = (site.url || 'https://fuzstar.org').replace(/\/$/, '')
  const logoUrl = `${origin}/brand/icon-512.png`
  const linkExchangeText = [
    `名称：${site.org.nameZh} ${site.org.name}`,
    `简介：${site.org.intro || ''}`,
    `链接：${origin}`,
    `Logo：${logoUrl}`,
  ].join('\n')

  const grouped = new Map<string, Friend[]>()
  for (const friend of friends) {
    const category = friend.category?.trim() || '其他'
    if (!grouped.has(category)) grouped.set(category, [])
    grouped.get(category)!.push(friend)
  }

  return (
    <div className="wharf-wide">
      <BerthHero code="05" label="友链" title="友链与合作" subtitle={site.collaborationLead} />
      {friends.length > 0 && (
        <section className="py-12">
          {Array.from(grouped.entries()).map(([category, entries]) => (
            <div key={category} className="mt-12 first:mt-0">
              <div className="flex items-baseline gap-4">
                <h2 className="sign-kicker">{category}</h2>
                <span className="font-mono text-xs text-salt-500 tabular-nums">{entries.length}</span>
                <span className="h-px flex-1 bg-wharf-600" />
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {entries.map((friend) => (
                  <FriendCard key={friend.url} friend={friend} />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
      <section className={`py-12 ${friends.length ? 'border-t border-wharf-600' : ''}`}>
        <h2 className="sign-kicker">合作说明</h2>
        <Prose html={site.collaboration} className="mt-5 max-w-2xl text-base" />
        <div className="ticket mt-8 max-w-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="sign-kicker text-xs">想互挂友链？直接抄这份本站资料</span>
            <CopyButton value={linkExchangeText} label="复制互链资料" />
          </div>
          <dl className="mt-4 space-y-1.5 text-xs text-salt-300">
            <div className="flex gap-3"><dt className="w-12 shrink-0 text-salt-500">名称</dt><dd>{site.org.nameZh} {site.org.name}</dd></div>
            <div className="flex gap-3"><dt className="w-12 shrink-0 text-salt-500">简介</dt><dd>{site.org.intro}</dd></div>
            <div className="flex gap-3"><dt className="w-12 shrink-0 text-salt-500">链接</dt><dd className="font-num">{origin}</dd></div>
            <div className="flex gap-3"><dt className="w-12 shrink-0 text-salt-500">Logo</dt><dd className="break-all font-num text-salt-500">{logoUrl}</dd></div>
          </dl>
        </div>
        {site.email && (
          <a
            href={`mailto:${site.email}`}
            className="mt-8 inline-flex items-center gap-2 rounded-md border border-amber-500 px-5 py-2.5 text-sm text-amber-300 transition-colors hover:bg-amber-500 hover:text-wharf-950"
          >
            <Mail className="size-4" /> {site.email}
          </a>
        )}
      </section>
    </div>
  )
}
