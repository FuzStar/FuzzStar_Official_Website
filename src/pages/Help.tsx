import { ChevronDown } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { CopyButton, platformLabel } from '@/components/Bits'
import { mc, site } from '@/content'

const STEPS = [
  {
    no: '01',
    title: '进社区群',
    desc: 'QQ 群是国内首选，人多热闹；频道可发帖，Discord 适合海外同好。任选其一，进来先看群公告。',
    copy: site.groups.find((g) => g.platform === 'qq')?.handle || '',
    copyLabel: '复制群号',
    link: site.groups.find((g) => g.platform === 'qq')?.url || '',
    linkText: '一键加群',
  },
  {
    no: '02',
    title: '注册 FurID 统一账号',
    desc: '社区身份系统，注册一次即可在留言板等社区服务登录，昵称与头像自动同步，别人冒充不了你。',
    copy: '',
    link: 'https://id.fuzstar.org',
    linkText: '打开 FurID',
  },
  {
    no: '03',
    title: '进方块世界',
    desc: 'Java 版地址直接填域名，走 SRV 不用填端口；基岩版地址相同但端口要手动填，目前仅对国内网络开放。',
    copy: mc.servers[0]?.address || '',
    copyLabel: '复制服务器地址',
    link: '/minecraft/join',
    linkText: '连接说明',
  },
]

const FAQ = [
  {
    q: 'FurID 账号是什么？一定要注册吗？',
    a: 'FurID 是社区的统一身份系统（id.fuzstar.org）。看留言不用登录；想发留言就需要 FurID 账号，昵称和头像由它统一提供，避免有人冒名发言。',
  },
  {
    q: '忘了 FurID 密码怎么办？',
    a: '在 FurID 登录页使用找回密码功能；邮箱没绑定或收不到邮件时，到 QQ 群找管理组人工处理。',
  },
  {
    q: '怎么删除自己发的留言？',
    a: '登录后，自己发的留言右上角会出现「删除」按钮，点一下确认即可。删除后不可恢复，管理组那边也会同步移除。',
  },
  {
    q: '为什么留言里不能发链接？',
    a: '留言板对所有外链一刀切，防的是广告和诈骗链接。真有好东西要分享，发到 QQ 群让管理组确认，或者写清楚名字让大家自己搜。',
  },
  {
    q: '在 MC 服被封禁了怎么申诉？',
    a: '先到「方块世界 → 封禁公示」查自己的记录和原因，再到 QQ 群找管理组申诉。处罚有分级，误封会撤。',
  },
  {
    q: '社区是谁在管？章程在哪看？',
    a: '日常工作由各部门成员分工负责，名单在「成员」页；组织架构、部门职责和行为边界写在「组织章程」里，目前是草案公示阶段，欢迎提意见。',
  },
]

export function Help() {
  return (
    <div className="pb-20">
      <BerthHero
        code="09"
        label="帮助"
        title="帮助中心"
        subtitle="从注册账号到进服开黑，新人常见的问题一次说清。没覆盖到的，进群问管理组。"
      />

      <div className="bg-wharf-900 pb-20">
        <div className="mx-auto max-w-4xl px-5 pt-12 sm:px-8">
          <section>
            <div className="flex items-center gap-4">
              <h2 className="sign-kicker shrink-0">新人上船三步走</h2>
              <span className="h-px flex-1 bg-wharf-600" />
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.no} className="ticket flex flex-col p-5">
                  <span className="font-num text-3xl font-bold text-wharf-500">{step.no}</span>
                  <h3 className="sign-title mt-3 text-lg text-salt-50">{step.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-salt-300">{step.desc}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-wharf-600 pt-3">
                    {step.copy && <CopyButton value={step.copy} label={step.copyLabel} />}
                    {step.link &&
                      (step.link.startsWith('http') ? (
                        <a
                          href={step.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-amber-500/50 bg-wharf-900 px-2.5 py-1 font-mono text-xs text-amber-300 transition-colors hover:border-amber-500"
                        >
                          {step.linkText}
                        </a>
                      ) : (
                        <a
                          href={step.link}
                          className="inline-flex items-center gap-1.5 border border-amber-500/50 bg-wharf-900 px-2.5 py-1 font-mono text-xs text-amber-300 transition-colors hover:border-amber-500"
                        >
                          {step.linkText}
                        </a>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-14">
            <div className="flex items-center gap-4">
              <h2 className="sign-kicker shrink-0">常见问题</h2>
              <span className="h-px flex-1 bg-wharf-600" />
              <span className="font-num text-xs text-salt-300 tabular-nums">{FAQ.length}</span>
            </div>
            <div className="mt-6 space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="ticket group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-salt-50 transition-colors group-open:text-amber-300">
                    {item.q}
                    <ChevronDown className="size-4 shrink-0 text-salt-300 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 border-t border-wharf-600 pt-3 text-sm leading-relaxed text-salt-300">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="mt-14">
            <div className="flex items-center gap-4">
              <h2 className="sign-kicker shrink-0">联系管理组</h2>
              <span className="h-px flex-1 bg-wharf-600" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {site.groups.map((group) => (
                <div key={group.platform} className="ticket flex items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <h3 className="text-base text-salt-50">{group.name || platformLabel(group.platform)}</h3>
                    <p className="mt-0.5 text-xs text-salt-300">
                      {platformLabel(group.platform)}
                      {group.note ? ` · ${group.note}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {group.handle && <CopyButton value={group.handle} />}
                    <a
                      href={group.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center border border-amber-500/50 bg-wharf-900 px-2.5 py-1 font-mono text-xs text-amber-300 transition-colors hover:border-amber-500"
                    >
                      前往
                    </a>
                  </div>
                </div>
              ))}
              <div className="ticket flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <h3 className="text-base text-salt-50">邮件联系</h3>
                  <p className="mt-0.5 text-xs text-salt-300">合作、举报或其他不便在群里说的事</p>
                </div>
                {site.email && <CopyButton value={site.email} />}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
