import { buttonVariants } from '@heroui/styles'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Menu, Moon, Search, Sun, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { eggs, mc, site } from '@/content'
import { cn } from '@/lib/utils'
import { ScrollProgress } from '@/components/magicui/scroll-progress'
import { SearchCompass } from '@/components/SearchCompass'
import { SplashScreen } from '@/components/SplashScreen'
import { BackToTop } from '@/components/BackToTop'
import { Snowfall } from '@/components/Snowfall'
import { siteNav } from '@/nav'
import { DesktopNav, MobileNav } from '@/components/NavMenu'
import { toggleTheme, useTheme } from '@/theme'

const HarborScene = lazy(() => import('@/scene/HarborScene').then((m) => ({ default: m.HarborScene })))

function ReactAtom({ className }: { className?: string }) {
  return (
    <svg viewBox="-11.5 -10.23174 23 20.46348" className={className} fill="none" aria-hidden="true">
      <circle cx="0" cy="0" r="2.05" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1">
        <ellipse rx="11" ry="4.2" />
        <ellipse rx="11" ry="4.2" transform="rotate(60)" />
        <ellipse rx="11" ry="4.2" transform="rotate(120)" />
      </g>
    </svg>
  )
}

function useEasterEggs() {
  const location = useLocation()
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (eggs.console) console.info(`%c${eggs.console}`, 'color:#df9a5c')
  }, [])

  // 其他组件（开屏、飘雪、状态页、3D 场景）通过这个事件借用彩蛋 toast
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onEgg = (e: Event) => {
      const text = (e as CustomEvent<string>).detail
      if (!text) return
      setToast(text)
      clearTimeout(timer)
      timer = setTimeout(() => setToast(''), 3200)
    }
    window.addEventListener('fz-egg', onEgg)
    return () => {
      window.removeEventListener('fz-egg', onEgg)
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    const sequence = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
    const keys = eggs.typing.keys
    let konamiAt = 0
    let typed = ''
    let timer: ReturnType<typeof setTimeout> | undefined

    const show = (text: string) => {
      if (!text) return
      setToast(text)
      clearTimeout(timer)
      timer = setTimeout(() => setToast(''), 3200)
    }

    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      konamiAt = e.key === sequence[konamiAt] ? konamiAt + 1 : e.key === sequence[0] ? 1 : 0
      if (konamiAt === sequence.length) {
        konamiAt = 0
        show(eggs.konami)
      }
      if (keys) {
        typed = (typed + e.key.toLowerCase()).slice(-keys.length)
        if (typed === keys.toLowerCase()) {
          typed = ''
          show(eggs.typing.text)
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (location.pathname !== '/' || !eggs.paw) return
    if (new URLSearchParams(location.search).has('paw')) {
      document.documentElement.classList.add('harbor-paw-cursor')
    }
  }, [location.pathname, location.search])

  return toast
}

export function Layout() {
  const location = useLocation()
  const isHome = location.pathname === '/'
  const toast = useEasterEggs()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const reducedMotion = useReducedMotion()
  const sectionKey = `/${location.pathname.split('/')[1] || ''}`
  const [bannerClosed, setBannerClosed] = useState(true)
  const [yearClicks, setYearClicks] = useState(0)
  const [yearToast, setYearToast] = useState('')
  const [reactSpin, setReactSpin] = useState(0)
  const theme = useTheme()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (site.banner?.on && site.banner.text) {
      setBannerClosed(localStorage.getItem('harbor-banner-closed') === site.banner.text)
    }
  }, [])

  const banner = site.banner?.on && site.banner.text ? site.banner : null
  const current = siteNav.find((item) => item.to === location.pathname)

  const onYearClick = () => {
    const next = yearClicks + 1
    setYearClicks(next)
    if (next >= 5 && eggs.year) {
      setYearToast(eggs.year)
      setYearClicks(0)
      setTimeout(() => setYearToast(''), 3200)
    }
  }

  return (
    <div className="relative min-h-screen bg-wharf-900">
      <SplashScreen />
      <ScrollProgress />
      {!isHome && (
        <div className="pointer-events-none fixed inset-0 z-0">
          <Suspense fallback={null}>
            <HarborScene mode="ambient" />
          </Suspense>
        </div>
      )}
      <Snowfall />

      {banner && !bannerClosed && (
        <div className="border-b border-amber-500/30 bg-wharf-800">
          <div className="wharf-wide flex items-center gap-3 py-2.5 text-sm">
            <Link to={banner.link || '/news'} className="flex-1 text-salt-100 transition-colors hover:text-amber-300">
              {banner.text}
            </Link>
            <button
              type="button"
              aria-label="关闭横幅"
              className="text-salt-500 transition-colors hover:text-salt-100"
              onClick={() => {
                setBannerClosed(true)
                localStorage.setItem('harbor-banner-closed', banner.text)
              }}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-wharf-600 bg-wharf-950">
        <div className="wharf-wide flex h-16 items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5" aria-label="回到首页">
            <img src="/brand/mark-64.webp" alt="" width={32} height={32} className="size-8" />
            <span className="sign-title text-xl tracking-tight">{site.org.name}</span>
            <span className="hidden border-l border-wharf-500 pl-2.5 font-num text-xs text-salt-500 sm:inline">
              {site.org.nameZh}
            </span>
          </Link>

          <DesktopNav />

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="搜索全站内容"
            className="ml-auto inline-flex h-9 items-center gap-2 border border-wharf-500 bg-wharf-900 px-2.5 text-xs text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300 md:ml-0"
          >
            <Search className="size-4" />
            <span className="hidden lg:inline">搜索</span>
            <kbd className="hidden border border-wharf-600 px-1 font-num text-[10px] text-salt-500 lg:inline">Ctrl K</kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
            title={theme === 'dark' ? '亮色模式' : '暗色模式'}
            className="inline-flex size-9 shrink-0 items-center justify-center border border-wharf-500 bg-wharf-900 text-salt-300 transition-colors hover:border-amber-500 hover:text-amber-300"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          <Link
            to="/join"
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'hidden shrink-0 rounded-none bg-rust-500 font-semibold text-white hover:bg-rust-400 md:inline-flex',
            )}
          >
            加入社区
            <ArrowRight className="size-4" />
          </Link>

          <button
            type="button"
            className="ml-0 inline-flex size-9 items-center justify-center rounded-none border border-wharf-500 text-salt-100 xl:hidden"
            aria-label="导航菜单"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          {current && <span className="hidden shrink-0 font-num text-xs text-salt-500 lg:inline">{current.code}</span>}
        </div>

        <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />
      </header>

      <main className="relative z-10">
        <motion.div
          key={sectionKey}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="relative z-10 border-t border-wharf-600 bg-wharf-950">
        <div className="wharf-wide flex flex-col gap-4 py-8 text-sm text-salt-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="sign-title text-base text-salt-100">{site.org.name}</span>
            <span>{site.org.nameZh}</span>
            <button
              type="button"
              aria-label="本站由 React 驱动"
              title="点一下"
              onClick={() => {
                setReactSpin((v) => v + 360)
                window.dispatchEvent(new CustomEvent('fz-egg', { detail: 'React真是太好用了你知道吗？' }))
              }}
              className="inline-flex text-salt-600 transition-colors hover:text-[#61dafb]"
            >
              <motion.span
                className="inline-flex"
                animate={{ rotate: reactSpin }}
                transition={{ duration: reducedMotion ? 0 : 0.6, ease: 'easeOut' }}
              >
                <ReactAtom className="size-3.5" />
              </motion.span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <Link to="/guestbook" className="transition-colors hover:text-amber-300">夜港留言簿</Link>
            <Link to="/gallery" className="transition-colors hover:text-amber-300">作品与资源</Link>
            <Link to="/charter" className="transition-colors hover:text-amber-300">组织章程</Link>
            <Link to="/community-rules" className="transition-colors hover:text-amber-300">社群规定</Link>
            <Link to="/terms" className="transition-colors hover:text-amber-300">社区公约</Link>
            {mc.config.afdian?.url && (
              <a href={mc.config.afdian.url} target="_blank" rel="noopener noreferrer" className="text-amber-400/90 transition-colors hover:text-amber-300">
                支持我们
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs">
            {eggs.night && new Date().getHours() < 5 && <span className="text-amber-400">{eggs.night}</span>}
            <button type="button" onClick={onYearClick} className="cursor-default hover:text-salt-300">
              © {new Date().getFullYear()} {site.org.name}
            </button>
            {site.icp && (
              <a href={site.icpUrl} target="_blank" rel="noopener noreferrer" className="hover:text-amber-300">
                {site.icp}
              </a>
            )}
          </div>
        </div>
      </footer>

      <SearchCompass open={searchOpen} onOpenChange={setSearchOpen} />
      <BackToTop />

      {(toast || yearToast) && (
        <div
          role="status"
          className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 rounded-md border border-amber-500/60 bg-wharf-950 px-5 py-2.5 text-sm text-salt-50"
        >
          {toast || yearToast}
        </div>
      )}
    </div>
  )
}
