import { ArrowUpRight, FileText, Scale, ShieldAlert } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'
import { communityRules, site } from '@/content'
import { useScrollSpy } from '@/hooks/useScrollSpy'

export function CommunityRules() {
  const ids = useMemo(() => communityRules.toc.map((item) => item.id), [communityRules.toc])
  const { activeId, select } = useScrollSpy(ids)
  const jump = (id: string) => {
    select(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const redlineId = communityRules.toc.find((item) => item.text.includes('绝对红线'))?.id

  return (
    <div className="wharf-wide">
      <BerthHero
        code="12"
        label="社群规定"
        title="社群管理规定"
        subtitle="FuzzStar（星绒社区）QQ 群与 QQ 频道的日常秩序、行为边界与处置依据。"
      />
      <div className="py-12">
        <div className="border border-amber-500/40 bg-wharf-950/80 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Scale className="size-4 text-amber-400" />
            <span className="sign-kicker text-amber-300">{communityRules.title}</span>
            {communityRules.version && (
              <span className="border border-amber-500/50 px-2 py-0.5 text-xs text-amber-300">
                {communityRules.version}
              </span>
            )}
            {communityRules.author && <span className="font-num text-xs text-salt-500">{communityRules.author}</span>}
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-salt-300">
            成员加入本社群即视为已阅读、理解并同意遵守本规定；管理员任职期间同时受第十一章管理监督条款约束。
            处置坚持先取证、后处理，过罚相当、量罚一致，任何人均无特权。
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {redlineId && (
              <button
                type="button"
                onClick={() => jump(redlineId)}
                className="inline-flex items-center gap-1.5 text-rust-400 transition-colors hover:text-amber-300"
              >
                <ShieldAlert className="size-4" />
                直达第五章 · 绝对红线（不设申诉）
              </button>
            )}
            <a
              href={`mailto:${site.email}?subject=${encodeURIComponent('社群管理规定意见反馈')}`}
              className="inline-flex items-center gap-1.5 text-salt-300 transition-colors hover:text-amber-300"
            >
              对条款有疑问或建议？联系管理组
            </a>
          </div>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2 lg:hidden">
          {communityRules.toc.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => jump(item.id)}
              className={`shrink-0 border px-3 py-1.5 text-xs transition-colors ${
                activeId === item.id ? 'border-amber-500 bg-amber-500/10 text-amber-300' : 'border-wharf-600 text-salt-300'
              }`}
            >
              {item.text}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <nav className="sticky top-24 border-l border-wharf-600 pl-5" aria-label="章节目录">
              <p className="sign-kicker mb-5">章节目录</p>
              <ul className="space-y-3">
                {communityRules.toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${encodeURIComponent(item.id)}`}
                      aria-current={activeId === item.id ? 'location' : undefined}
                      onClick={(e) => {
                        e.preventDefault()
                        jump(item.id)
                      }}
                      className={`block text-sm leading-snug transition-colors hover:text-amber-300 ${
                        activeId === item.id ? 'font-medium text-amber-300' : 'text-salt-300'
                      }`}
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <div className="min-w-0 max-w-3xl">
            <div className="mb-6 flex items-center justify-between border-b border-wharf-600 pb-4 text-xs text-salt-500">
              <span className="inline-flex items-center gap-2">
                <FileText className="size-3.5" />
                共十三章
              </span>
              <Link to="/terms" className="hover:text-amber-300">《社区公约》 →</Link>
            </div>
            <Prose html={communityRules.html} className="text-base" />

            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              <Link
                to="/terms"
                className="group flex items-center justify-between gap-3 border border-wharf-600 bg-wharf-950 p-4 transition-colors hover:border-amber-500/60"
              >
                <div>
                  <div className="sign-kicker text-xs text-amber-400">社区公约</div>
                  <div className="sign-title mt-1 text-lg group-hover:text-amber-300">简短的相处约定</div>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-salt-500 transition-colors group-hover:text-amber-300" />
              </Link>
              <Link
                to="/charter"
                className="group flex items-center justify-between gap-3 border border-wharf-600 bg-wharf-950 p-4 transition-colors hover:border-amber-500/60"
              >
                <div>
                  <div className="sign-kicker text-xs text-amber-400">组织章程</div>
                  <div className="sign-title mt-1 text-lg group-hover:text-amber-300">组织如何运转与议事</div>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-salt-500 transition-colors group-hover:text-amber-300" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
