import { ArrowLeft, ArrowRight, ExternalLink, Mail } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ChartScale, Stamp } from '@/components/ChartDecor'
import { CopyButton, Prose } from '@/components/Bits'
import { members } from '@/content'

export function MemberDetail() {
  const { slug = '' } = useParams()
  const index = members.findIndex((m) => m.slug === decodeURIComponent(slug))
  const member = index >= 0 ? members[index] : undefined

  if (!member) {
    return (
      <div className="wharf-wide py-24 text-center">
        <p className="sign-kicker">CREW DOSSIER / NOT FOUND</p>
        <h1 className="sign-title mt-4 text-3xl">这名船员不在名册上</h1>
        <p className="mt-3 text-sm text-salt-500">链接里的名字可能已经改过，回成员名单看看吧。</p>
        <Link to="/members" className="mt-8 inline-flex items-center gap-2 text-amber-300 hover:underline">
          <ArrowLeft className="size-4" /> 返回工作人员名单
        </Link>
      </div>
    )
  }

  const code = String(index + 1).padStart(2, '0')
  const prev = members[(index - 1 + members.length) % members.length]
  const next = members[(index + 1) % members.length]

  return (
    <div className="wharf-wide max-w-5xl pb-20 pt-10 sm:pt-14">
      <Link
        to="/members"
        className="inline-flex items-center gap-2 text-xs text-salt-400 transition-colors hover:text-amber-300"
      >
        <ArrowLeft className="size-3.5" /> 返回工作人员名单
      </Link>

      <article className="ticket ticket-perf mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-wharf-600 bg-wharf-950/60 px-6 py-3 font-num text-[11px] tracking-widest text-salt-500 sm:px-10">
          <span>CREW DOSSIER / BERTH 02</span>
          <span className="text-amber-400">FILE NO. {code}</span>
        </div>

        <div className="grid lg:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="border-b border-wharf-600 bg-wharf-950/40 p-6 sm:p-8 lg:border-b-0 lg:border-r">
            <div className="flex flex-col items-start gap-6">
              {member.avatar && (
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="size-24 border-2 border-amber-500/40 bg-wharf-800 object-cover sm:size-28"
                />
              )}
              <div className="w-full space-y-3 border-t border-wharf-600 pt-5 text-sm">
                <div className="sign-kicker">联络频道</div>
                {member.qq && (
                  <div className="flex items-center justify-between gap-2 text-salt-300">
                    <span className="font-num text-xs text-salt-500 tabular-nums">QQ {member.qq}</span>
                    <CopyButton value={member.qq} label="复制" />
                  </div>
                )}
                {member.email && (
                  <a
                    href={`mailto:${member.email}`}
                    className="flex items-center gap-2 break-all text-xs text-salt-300 transition-colors hover:text-amber-300"
                  >
                    <Mail className="size-3.5 shrink-0 text-amber-400" />
                    {member.email}
                  </a>
                )}
                {member.links?.map((link) =>
                  link.url ? (
                    <a
                      key={link.label}
                      href={link.url}
                      target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                      rel={link.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                      className="flex items-center justify-between gap-2 text-xs text-salt-300 transition-colors hover:text-amber-300"
                    >
                      <span className="break-all">{link.label}</span>
                      {!link.url.startsWith('mailto:') && <ExternalLink className="size-3.5 shrink-0 text-salt-500" />}
                    </a>
                  ) : (
                    <div key={link.label} className="flex items-center justify-between gap-2 text-xs text-salt-300">
                      <span>{link.label}</span>
                      {link.value && <span className="font-mono text-[11px] text-salt-500">{link.value}</span>}
                    </div>
                  ),
                )}
                {!member.qq && !member.email && member.links?.length === 0 && (
                  <p className="text-xs text-salt-500">这位船员选择保持安静。</p>
                )}
              </div>
              <Stamp lines={['FUZZSTAR', `CREW ${code}`, 'ON DUTY']} />
            </div>
          </aside>

          <div className="min-w-0 p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="bg-rust-500 px-2.5 py-0.5 text-xs font-semibold text-salt-50">{member.role || '成员'}</span>
              {member.joined && (
                <span className="font-num text-xs text-salt-500 tabular-nums">入港 {member.joined}</span>
              )}
            </div>
            <h1 className="sign-title mt-4 text-3xl leading-tight sm:text-5xl">{member.name}</h1>
            <div className="mt-5 max-w-md">
              <ChartScale label={`CREW ${code}`} />
            </div>

            {member.motto && <p className="sign-title mt-6 text-lg text-amber-300 sm:text-xl">「{member.motto}」</p>}

            {member.bio && (
              <div className="mt-6 border-l-2 border-amber-500/60 pl-4 text-base leading-relaxed text-salt-100">
                {member.bio}
              </div>
            )}

            {member.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {member.tags.map((tag) => (
                  <span key={tag} className="border border-wharf-500 bg-wharf-900/60 px-2.5 py-1 font-num text-xs text-salt-300">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {member.detail && (
              <div className="mt-8 border-t border-wharf-600 pt-7">
                <div className="sign-kicker mb-5">个人档案</div>
                <Prose html={member.detail} />
              </div>
            )}

            {member.projects.length > 0 && (
              <div className="mt-9 border-t border-wharf-600 pt-7">
                <div className="sign-kicker mb-5">经手项目</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {member.projects.map((project) => {
                    const inner = (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          <span className="sign-title text-lg text-salt-50 group-hover:text-amber-300">{project.name}</span>
                          {project.url && <ExternalLink className="size-3.5 shrink-0 text-salt-500 group-hover:text-amber-300" />}
                        </div>
                        {project.role && <div className="mt-1 text-xs text-amber-400">{project.role}</div>}
                        {project.desc && <p className="mt-2 text-xs leading-relaxed text-salt-300">{project.desc}</p>}
                      </>
                    )
                    return project.url ? (
                      <a
                        key={project.name}
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ticket group block p-4 transition-colors hover:border-amber-500/50"
                      >
                        {inner}
                      </a>
                    ) : (
                      <div key={project.name} className="ticket group p-4">
                        {inner}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </article>

      {members.length > 1 && (
        <nav aria-label="切换船员档案" className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link to={`/members/${prev.slug}`} className="ticket group flex items-center justify-between gap-4 p-4 transition-colors hover:border-amber-500/50">
            <span>
              <span className="sign-kicker block text-[11px]">上一位船员</span>
              <span className="sign-title mt-1 block text-lg group-hover:text-amber-300">{prev.name}</span>
            </span>
            <ArrowLeft className="size-4 text-salt-500 group-hover:text-amber-300" />
          </Link>
          <Link to={`/members/${next.slug}`} className="ticket group flex items-center justify-between gap-4 p-4 transition-colors hover:border-amber-500/50">
            <span>
              <span className="sign-kicker block text-[11px]">下一位船员</span>
              <span className="sign-title mt-1 block text-lg group-hover:text-amber-300">{next.name}</span>
            </span>
            <ArrowRight className="size-4 text-salt-500 group-hover:text-amber-300" />
          </Link>
        </nav>
      )}
    </div>
  )
}
