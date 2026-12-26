import { ArrowUpRight, FileText, Mail, ScrollText } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Prose } from '@/components/Bits'
import { charter, site } from '@/content'
import { useScrollSpy } from '@/hooks/useScrollSpy'

export function Charter() {
  const ids = useMemo(() => charter.toc.map((item) => item.id), [charter.toc])
  const { activeId, select } = useScrollSpy(ids)
  const jump = (id: string) => {
    select(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="wharf-wide">
      <BerthHero code="07" label="章程" title="组织章程" subtitle="星绒社区（FuzzStar）共同约定的规则文本，公开征求意见中。" />
      <div className="py-12">
        <div className="border border-amber-500/40 bg-wharf-950/80 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <ScrollText className="size-4 text-amber-400" />
            <span className="sign-kicker text-amber-300">{charter.version || '草案公示版'}</span>
            <span className="border border-amber-500/50 px-2 py-0.5 text-xs text-amber-300">{charter.status}</span>
            {charter.updated && <span className="font-num text-xs text-salt-500">更新日期 {charter.updated}</span>}
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-salt-300">
            本页面公示的是章程草案，用于公开征求意见，尚未正式生效。文中观察期、会议与表决人数、公示期限、金额线等数值均为草案拟定值，最终以管理委员会表决通过的正式文本为准。欢迎对条款提出修改意见。
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <a href={`mailto:${site.email}?subject=${encodeURIComponent('组织章程草案意见反馈')}`} className="inline-flex items-center gap-1.5 text-amber-300 transition-colors hover:text-amber-200">
              <Mail className="size-4" />
              反馈章程意见（{site.email}）
            </a>
            <Link to="/community-rules" className="inline-flex items-center gap-1 text-salt-300 transition-colors hover:text-amber-300">
              同时阅读《社群管理规定》
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link to="/terms" className="inline-flex items-center gap-1 text-salt-300 transition-colors hover:text-amber-300">
              同时阅读《社区公约》
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2 lg:hidden">
          {charter.toc.map((item) => (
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

        <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[230px_1fr]">
          <aside className="hidden lg:block">
            <nav className="sticky top-24 border-l border-wharf-600 pl-5" aria-label="章节目录">
              <p className="sign-kicker mb-5">章节目录</p>
              <ul className="space-y-3.5">
                {charter.toc.map((item) => (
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
                共八章三十条
              </span>
              <Link to="/terms" className="hover:text-amber-300">《社区公约》全文 →</Link>
            </div>
            <Prose html={charter.html} className="text-base" />
          </div>
        </div>
      </div>
    </div>
  )
}
