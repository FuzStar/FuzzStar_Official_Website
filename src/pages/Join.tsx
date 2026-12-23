import { ArrowRight, ArrowUpRight, ClipboardList, Mail } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { CopyButton, platformLabel, Prose } from '@/components/Bits'
import { Reveal } from '@/components/Reveal'
import { site, type Role } from '@/content'

function DeptCard({ role, index }: { role: Role; index: number }) {
  return (
    <article className="ticket flex h-full flex-col p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-num text-2xl font-bold text-amber-400 tabular-nums">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="flex items-center gap-2">
          {role.slots && (
            <span className="rounded border border-amber-500/50 px-2 py-0.5 font-mono text-xs text-amber-300">
              {role.slots}
            </span>
          )}
          {role.note && (
            <span className="rounded border border-rust-400/60 bg-rust-500/10 px-2 py-0.5 text-xs text-rust-400">
              {role.note}
            </span>
          )}
        </div>
      </div>
      <h3 className="sign-title mt-3 text-2xl">{role.title}</h3>
      {role.duty && (
        <div className="mt-5">
          <div className="sign-kicker">工作内容</div>
          <Prose html={role.duty} className="mt-1.5 text-sm" />
        </div>
      )}
      {role.requirement && (
        <div className="mt-4 border-t border-wharf-600 pt-4">
          <div className="sign-kicker">能力要求</div>
          <Prose html={role.requirement} className="mt-1.5 text-sm" />
        </div>
      )}
      {role.groups.length > 0 && (
        <div className="mt-5 grid gap-3">
          {role.groups.map((group) => (
            <div key={group.title} className="border border-wharf-600 bg-wharf-950/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-salt-50">{group.title}</h4>
                {group.slots && <span className="font-mono text-xs text-amber-300">{group.slots}</span>}
              </div>
              {group.duty && <Prose html={group.duty} className="mt-2 text-xs" />}
              {group.requirement && <Prose html={group.requirement} className="mt-2 text-xs" />}
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

export function Join() {
  const hasForm = Boolean(site.recruitForm.url)

  return (
    <div className="wharf-wide">
      <BerthHero code="06" label="加入" title="加入我们" subtitle={site.joinLead} />

      <section className="py-12">
        <h2 className="sign-kicker">进社群</h2>
        <p className="sign-title mt-3 text-2xl">先来聊两句</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {site.groups.map((group) => (
            <div key={group.url} className="ticket flex h-full flex-col gap-3 p-5">
              <div>
                <h3 className="text-base text-salt-50">{group.name || platformLabel(group.platform)}</h3>
                <p className="text-xs text-salt-500">{platformLabel(group.platform)}</p>
              </div>
              {group.note && <p className="text-sm text-salt-300">{group.note}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-2">
                {group.handle && <CopyButton value={group.handle} label="复制号码" />}
                <a
                  href={group.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-amber-300 hover:text-amber-400"
                >
                  前往 <ArrowRight className="size-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-wharf-600 py-14 sm:py-16">
        <div className="sign-kicker">组织招新 · RECRUITMENT</div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="sign-title text-3xl sm:text-5xl">「{site.org.name}」组织招新</h2>
          <span className="font-num text-sm text-salt-500">第二次招募进行中</span>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          {hasForm && (
            <Reveal>
              <div className="ticket flex h-full flex-col justify-between border-amber-500/50 bg-wharf-800 p-6 sm:p-8">
                <div>
                  <div className="flex items-center gap-2 text-amber-300">
                    <ClipboardList className="size-4" />
                    <span className="sign-kicker">报名入口</span>
                  </div>
                  <h3 className="sign-title mt-4 text-2xl leading-snug sm:text-3xl">{site.recruitForm.title}</h3>
                  <p className="mt-3 text-sm text-salt-300">报名统一通过问卷提交，请在填写前确认满足下方基本要求。</p>
                </div>
                <div className="mt-8">
                  <a
                    href={site.recruitForm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-amber-500 px-6 py-3 text-sm font-semibold text-wharf-950 transition-colors hover:bg-amber-400"
                  >
                    填写招募问卷
                    <ArrowUpRight className="size-4" />
                  </a>
                </div>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.06}>
            <div className="ticket h-full border-l-2 border-l-rust-500 p-6 sm:p-8">
              <Prose html={site.recruitNote} />
            </div>
          </Reveal>
        </div>

        {site.recruitSteps.length > 0 && (
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {site.recruitSteps.map((step, i) => (
              <li key={step.title} className="ticket p-4">
                <span className="font-num text-xs text-amber-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <p className="sign-title mt-2 text-base">{step.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-salt-300">{step.desc}</p>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-12 flex items-baseline justify-between gap-4 border-b border-wharf-600 pb-4">
          <h3 className="sign-title text-2xl">开放部门</h3>
          <span className="font-num text-xs text-salt-500 tabular-nums">{site.roles.length} 个岗位方向</span>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {site.roles.map((role, i) => (
            <Reveal key={role.title} delay={i * 0.04}>
              <DeptCard role={role} index={i} />
            </Reveal>
          ))}
        </div>

        {site.email && (
          <p className="mt-10 text-sm text-salt-500">
            招新咨询：
            <a href={`mailto:${site.email}`} className="ml-1 inline-flex items-center gap-1 text-amber-300 hover:text-amber-400">
              <Mail className="size-3.5" /> {site.email}
            </a>
          </p>
        )}
      </section>
    </div>
  )
}
