import { useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { Layout } from '@/components/Layout'
import { About } from '@/pages/About'
import { Charter } from '@/pages/Charter'
import { CommunityRules } from '@/pages/CommunityRules'
import { Changjinhu } from '@/pages/Changjinhu'
import { GuestbookAdmin } from '@/pages/admin/GuestbookAdmin'
import { Guestbook } from '@/pages/Guestbook'
import { Help } from '@/pages/Help'
import { Gallery } from '@/pages/Gallery'
import { StatusPage } from '@/pages/Status'
import { NewYear, SpringFestival } from '@/pages/NewYear'
import { Terms } from '@/pages/Terms'
import { Friends } from '@/pages/Friends'
import { Home } from '@/pages/Home'
import { Join } from '@/pages/Join'
import { Members } from '@/pages/Members'
import { MemberDetail } from '@/pages/MemberDetail'
import { News, NewsDetail } from '@/pages/News'
import { McBans } from '@/pages/mc/McBans'
import { McDocs, McDocDetail } from '@/pages/mc/McDocs'
import { McGuide } from '@/pages/mc/McGuide'
import { McChangelog } from '@/pages/mc/McChangelog'
import { McHome } from '@/pages/mc/McHome'
import { McJoin } from '@/pages/mc/McJoin'
import { McLayout } from '@/pages/mc/McLayout'
import { McNews, McNewsDetail } from '@/pages/mc/McNews'
import { McRules } from '@/pages/mc/McRules'
import { about, members, mc, notices, site } from '@/content'

const DEFAULT_DESC = `${site.org.nameZh}（${site.org.name}）是一个非官方的福瑞同好组织，把散在各处的同好聚到一处。`

function resolvePageMeta(rawPathname: string) {
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : '/'
  const staticMeta: Record<string, { title: string; description: string; image: string }> = {
    '/': { title: `${site.org.nameZh} ${site.org.name}`, description: site.org.intro || DEFAULT_DESC, image: '/og-image.png' },
    '/about': { title: `关于我们 · ${site.org.nameZh}`, description: about.lead || DEFAULT_DESC, image: '/og/about.png' },
    '/members': { title: `工作人员 · ${site.org.nameZh}`, description: '社区靠这些人出力维持。来看看星绒社区的船员名册。', image: '/og/members.png' },
    '/news': { title: `新闻与公告 · ${site.org.nameZh}`, description: '社区动态、活动安排和招募消息，都记在这里。', image: '/og/news.png' },
    '/friends': { title: `友链与合作 · ${site.org.nameZh}`, description: site.collaborationLead || '友好社区与合作伙伴。', image: '/og/friends.png' },
    '/join': { title: `加入我们 · ${site.org.nameZh}`, description: site.joinLead || DEFAULT_DESC, image: '/og/join.png' },
    '/charter': { title: `组织章程（草案公示）· ${site.org.nameZh}`, description: '星绒社区（FuzzStar）组织章程草案公示：成员身份、部门职责、行为边界、申诉与资产原则。', image: '/og/about.png' },
    '/community-rules': { title: `社群管理规定 · ${site.org.nameZh}`, description: 'FuzzStar（星绒社区）社群管理规定：入群须知、友善共识、绝对红线、内容分级、版权保护、约稿交易与处罚申诉。', image: '/og/about.png' },
    '/help': { title: `帮助中心 · ${site.org.nameZh}`, description: '新人上船三步走、常见问题解答与联系管理组的方式，从注册账号到进服开黑一次说清。', image: '/og-image.png' },
    '/status': { title: `服务状态 · ${site.org.nameZh}`, description: '星港各服务实时状态：官网、留言簿、统一身份与 MC 服务器在线情况，每分钟自动检测。', image: '/og-image.png' },
    '/gallery': { title: `作品与资源 · ${site.org.nameZh}`, description: '船员们的绘画作品、截图与社区资源下载，持续收集中。', image: '/og-image.png' },
    '/terms': { title: `社区公约 · ${site.org.nameZh}`, description: '几条大家都要守的约定，简短，但认真算数。', image: '/og/terms.png' },
    '/guestbook': { title: `夜港留言簿 · ${site.org.nameZh}`, description: '靠岸的船员留下一句话：星绒社区夜港留言簿，登录统一账号即可留言。', image: '/og-image.png' },
    '/changjinhu': { title: `长津湖战役胜利76周年纪念日 · ${site.org.nameZh}`, description: '铭记历史，缅怀先烈。纪念 1950 年 12 月 24 日长津湖战役胜利，致敬最可爱的人。', image: '/og-image.png' },
    '/new-year': { title: `2027 跨年倒计时 · ${site.org.nameZh}`, description: '夜港跨年倒计时：距离 2027 年 1 月 1 日零点（北京时间），一起来守岁。', image: '/og-image.png' },
    '/2027': { title: `2027 跨年倒计时 · ${site.org.nameZh}`, description: '夜港跨年倒计时：距离 2027 年 1 月 1 日零点（北京时间），一起来守岁。', image: '/og-image.png' },
    '/spring-festival': { title: `2027 春节倒计时 · ${site.org.nameZh}`, description: '夜港春节守岁倒计时：距离 2027 年 2 月 6 日正月初一零点（北京时间，除夕 2 月 5 日），一起来过年。', image: '/og-image.png' },
    '/chunjie': { title: `2027 春节倒计时 · ${site.org.nameZh}`, description: '夜港春节守岁倒计时：距离 2027 年 2 月 6 日正月初一零点（北京时间，除夕 2 月 5 日），一起来过年。', image: '/og-image.png' },
    '/minecraft': { title: `${mc.config.name} · ${site.org.nameZh}`, description: mc.config.seo?.description || mc.config.intro, image: '/og/minecraft.png' },
    '/minecraft/docs': { title: `文档中心 · ${mc.config.name}`, description: '从客户端准备到各服玩法机制，方块世界的官方说明书都在这里。', image: '/og/minecraft.png' },
    '/minecraft/news': { title: `星港动态 · ${mc.config.name}`, description: `${mc.config.name}的版本更新、维护通知与活动记录。`, image: '/og/minecraft.png' },
    '/minecraft/guide': { title: `指令教程 · ${mc.config.name}`, description: '领地、商店、传送、技能等常用指令速查与教程。', image: '/og/minecraft.png' },
    '/minecraft/changelog': { title: `更新日志 · ${mc.config.name}`, description: '方块世界版本迭代、玩法更新与升级提示记录。', image: '/og/minecraft.png' },
    '/minecraft/rules': { title: `服务器规则 · ${mc.config.name}`, description: '入服前请读一遍：三条红线、分级处罚与举报处理规则。', image: '/og/minecraft.png' },
    '/minecraft/join': { title: `加入说明 · ${mc.config.name}`, description: 'Java 版与基岩版连接地址、正版与外置登录方式说明。', image: '/og/minecraft.png' },
    '/minecraft/bans': { title: `封禁公示 · ${mc.config.name}`, description: '当前生效与历史封禁记录公开查询。', image: '/og/minecraft.png' },
  }

  if (pathname === '/admin/guestbook') {
    return { title: `留言板管理台 · ${site.org.nameZh}`, description: '留言板内部管理页面。', image: '/og-image.png', noindex: true }
  }

  if (staticMeta[pathname]) return { ...staticMeta[pathname], noindex: false }

  if (pathname.startsWith('/minecraft/docs/')) {
    const doc = mc.docs.find((d) => `/minecraft/docs/${d.slug}` === pathname)
    if (doc) return { title: `${doc.title} · ${mc.config.name}`, description: doc.description || mc.config.intro, image: '/og/minecraft.png', noindex: false }
  }
  if (pathname.startsWith('/minecraft/news/')) {
    const item = mc.news.find((n) => `/minecraft/news/${n.slug}` === pathname)
    if (item) return { title: `${item.title} · 星港动态`, description: item.description || mc.config.intro, image: '/og/minecraft.png', noindex: false }
  }
  if (pathname.startsWith('/news/')) {
    const notice = notices.find((n) => `/news/${n.slug}` === pathname)
    if (notice) return { title: `${notice.title} · ${site.org.nameZh}`, description: notice.summary || DEFAULT_DESC, image: '/og/news.png', noindex: false }
  }
  if (pathname.startsWith('/members/')) {
    const member = members.find((m) => `/members/${m.slug}` === pathname)
    if (member) {
      return { title: `${member.name} · 船员档案 - ${site.org.nameZh}`, description: member.bio || member.motto || DEFAULT_DESC, image: '/og/members.png', noindex: false }
    }
  }
  return { title: `404 · 泊位未登记 - ${site.org.nameZh}`, description: DEFAULT_DESC, image: '/og-image.png', noindex: true }
}

function setMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function DocumentMeta() {
  const location = useLocation()
  useEffect(() => {
    const meta = resolvePageMeta(location.pathname)
    const origin = (site.url || window.location.origin).replace(/\/$/, '')
    document.title = meta.title
    setMetaTag('meta[name="description"]', 'name', 'description', meta.description)
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title)
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description)
    const cleanPath = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, '') : '/'
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', `${origin}${cleanPath}`)
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = `${origin}${cleanPath}`
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', meta.image.startsWith('http') ? meta.image : `${origin}${meta.image}`)
    if (meta.noindex) setMetaTag('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow')
    else document.head.querySelector('meta[name="robots"]')?.remove()
  }, [location.pathname])

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return
    }
    const id = decodeURIComponent(location.hash.slice(1))
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)
    return () => clearTimeout(timer)
  }, [location.pathname, location.hash])
  return null
}

function NotFound() {
  return (
    <div className="wharf-wide py-24 text-center">
      <div className="sign-kicker">泊位未登记</div>
      <h1 className="sign-title mt-4 text-3xl">这一页走丢了</h1>
      <Link to="/" className="mt-6 inline-block text-sm text-amber-300 hover:text-amber-400">
        回到首页
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <>
      <DocumentMeta />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/members" element={<Members />} />
          <Route path="/members/:slug" element={<MemberDetail />} />
          <Route path="/news" element={<News />} />
          <Route path="/news/:slug" element={<NewsDetail />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/join" element={<Join />} />
          <Route path="/charter" element={<Charter />} />
          <Route path="/community-rules" element={<CommunityRules />} />
          <Route path="/help" element={<Help />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/changjinhu" element={<Changjinhu />} />
          <Route path="/admin/guestbook" element={<GuestbookAdmin />} />
          <Route path="/guestbook" element={<Guestbook />} />
          <Route path="/new-year" element={<NewYear />} />
          <Route path="/2027" element={<NewYear />} />
          <Route path="/spring-festival" element={<SpringFestival />} />
          <Route path="/chunjie" element={<SpringFestival />} />
          <Route path="/minecraft" element={<McLayout />}>
            <Route index element={<McHome />} />
            <Route path="docs" element={<McDocs />} />
            <Route path="docs/:slug" element={<McDocDetail />} />
            <Route path="news" element={<McNews />} />
            <Route path="news/:slug" element={<McNewsDetail />} />
            <Route path="guide" element={<McGuide />} />
            <Route path="changelog" element={<McChangelog />} />
            <Route path="rules" element={<McRules />} />
            <Route path="bans" element={<McBans />} />
            <Route path="join" element={<McJoin />} />
            <Route path="links" element={<Navigate to="/friends" replace />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  )
}
