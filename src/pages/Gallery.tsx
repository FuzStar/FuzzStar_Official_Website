import { Anchor, UploadCloud } from 'lucide-react'
import { BerthHero } from '@/components/BerthHero'
import { CopyButton } from '@/components/Bits'
import { gallery, site } from '@/content'

export function Gallery() {
  return (
    <div className="pb-20">
      <BerthHero code="11" label="作品墙" title="作品与资源" subtitle={gallery.lead || '船员们的画、截图和好用的东西都停在这个泊位。'} />

      <div className="bg-wharf-900 pb-20">
        <div className="mx-auto max-w-4xl px-5 pt-12 sm:px-8">
          <section>
            <div className="flex items-center gap-4">
              <h2 className="sign-kicker shrink-0">船员作品</h2>
              <span className="h-px flex-1 bg-wharf-600" />
              <span className="font-num text-xs text-salt-300 tabular-nums">{gallery.works.length}</span>
            </div>

            {gallery.works.length > 0 ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {gallery.works.map((work) => (
                  <article key={`${work.title}-${work.author}`} className="ticket group overflow-hidden">
                    <div className="aspect-video w-full overflow-hidden border-b border-wharf-600 bg-wharf-950">
                      <img
                        src={work.image}
                        alt={work.title}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="sign-title text-lg text-salt-50">{work.title}</h3>
                        <span className="shrink-0 text-xs text-salt-300">{work.author}</span>
                      </div>
                      {work.desc && <p className="mt-2 text-sm leading-relaxed text-salt-300">{work.desc}</p>}
                      {work.date && <p className="mt-3 font-num text-xs text-salt-300 tabular-nums">{work.date}</p>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-6 border border-dashed border-wharf-500 bg-wharf-800 px-6 py-12 text-center">
                <span className="mx-auto flex size-12 items-center justify-center border border-wharf-600 bg-wharf-900 text-amber-400">
                  <Anchor className="size-5" />
                </span>
                <p className="sign-title mt-4 text-xl text-salt-50">作品墙还空着</p>
                <p className="mt-2 text-sm text-salt-300">第一批画作虚位以待，投稿方式见下方说明。</p>
              </div>
            )}
          </section>

          <section className="mt-14">
            <div className="flex items-center gap-4">
              <h2 className="sign-kicker shrink-0">资源下载</h2>
              <span className="h-px flex-1 bg-wharf-600" />
              <span className="font-num text-xs text-salt-300 tabular-nums">{gallery.resources.length}</span>
            </div>

            {gallery.resources.length > 0 ? (
              <div className="mt-6 space-y-3">
                {gallery.resources.map((res) => (
                  <a
                    key={res.name}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ticket flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-medium text-salt-50">{res.name}</h3>
                      {res.desc && <p className="mt-0.5 truncate text-xs text-salt-300">{res.desc}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-num text-xs text-salt-300 tabular-nums">
                      {res.size && <span>{res.size}</span>}
                      {res.date && <span>{res.date}</span>}
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-6 border border-wharf-600 bg-wharf-800 px-5 py-6 text-sm text-salt-300">
                资源区整理中——客户端整合包、壁纸与头像框素材上架后会出现在这里。
              </p>
            )}
          </section>

          <section className="mt-14">
            <div className="flex items-center gap-4">
              <h2 className="sign-kicker shrink-0">投稿说明</h2>
              <span className="h-px flex-1 bg-wharf-600" />
            </div>
            <div className="ticket mt-6 p-5 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center border border-amber-500/30 bg-wharf-900 text-amber-400">
                  <UploadCloud className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="sign-title text-lg text-salt-50 sm:text-xl">怎么投稿</div>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-salt-300">
                    <li>· 绘画、兽设、游戏截图等原创作品优先，转载作品需注明原作者；</li>
                    <li>· 到 QQ 群私聊管理组发图，或发邮件附上作品与署名信息；</li>
                    <li>· 资源投稿（壁纸包、素材、整合包）请先在群里说一声，管理组确认后上架。</li>
                  </ul>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-wharf-600 pt-4">
                    {site.groups.find((g) => g.platform === 'qq')?.handle && (
                      <CopyButton value={site.groups.find((g) => g.platform === 'qq')!.handle} label="复制 QQ 群号" />
                    )}
                    {site.email && <CopyButton value={site.email} label="复制邮箱" />}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
