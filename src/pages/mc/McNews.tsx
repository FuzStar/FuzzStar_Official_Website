import { ArrowLeft, ArrowUpRight, Rss } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { Prose, ShareLinkButton } from '@/components/Bits'
import { Reveal } from '@/components/Reveal'
import { mc } from '@/content'

export function McNews() {
  return (
    <>
      <BerthHero code="04" label="方块世界 · 动态" title="星港动态" subtitle="更新、活动与公告，都记在这里。" />
      <div className="wharf-wide py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="sign-kicker">HARBOR LOG · 共 {mc.news.length} 条</div>
          <a
            href="/mc-feed.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 border border-wharf-600 px-2.5 py-1.5 text-xs text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
          >
            <Rss className="size-3.5" /> RSS 订阅
          </a>
        </div>
        <div className="mt-8 space-y-4">
          {mc.news.map((item, i) => (
            <Reveal key={item.slug} delay={i * 0.04}>
              <Link to={`/minecraft/news/${item.slug}`} className="ticket notice-row group flex items-start justify-between gap-4 p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3 font-num text-xs text-salt-500 tabular-nums">
                    <span>{item.date}</span>
                    <span className="border border-amber-500/50 px-1.5 py-0.5 text-amber-300">{item.tag}</span>
                  </div>
                  <h2 className="sign-title mt-3 text-xl transition-colors group-hover:text-amber-300">{item.title}</h2>
                  {item.description && <p className="mt-2 text-sm leading-relaxed text-salt-300">{item.description}</p>}
                </div>
                <ArrowUpRight className="notice-row-arrow mt-1 size-4 shrink-0 text-amber-400" />
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  )
}

export function McNewsDetail() {
  const { slug } = useParams()
  const item = mc.news.find((n) => n.slug === slug)
  if (!item) {
    return (
      <div className="wharf-wide py-24 text-center">
        <p className="text-salt-500">这条动态不存在。</p>
        <Link to="/minecraft/news" className="mt-4 inline-block text-sm text-amber-300">返回动态</Link>
      </div>
    )
  }
  return (
    <div className="wharf-wide max-w-3xl py-12">
      <Link to="/minecraft/news" className="inline-flex items-center gap-1.5 text-sm text-salt-500 transition-colors hover:text-amber-300">
        <ArrowLeft className="size-4" /> 返回动态
      </Link>
      <div className="sign-kicker mt-8">{item.date.replace(/-/g, '.')} · {item.tag}</div>
      <h1 className="sign-title mt-3 text-3xl leading-tight sm:text-4xl">{item.title}</h1>
      {item.description && <p className="mt-4 text-base text-salt-300">{item.description}</p>}
      <div className="mt-6">
        <ShareLinkButton label="复制本页链接" />
      </div>
      <hr className="tide-rule my-10" />
      <Prose html={item.html} className="text-base" />
    </div>
  )
}
