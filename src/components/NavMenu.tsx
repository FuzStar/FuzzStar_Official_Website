import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { navTree, type NavGroup } from '@/nav'
import { cn } from '@/lib/utils'

function isPathActive(pathname: string, to: string) {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

function groupActive(pathname: string, group: NavGroup) {
  return isPathActive(pathname, group.to) || Boolean(group.children?.some((c) => isPathActive(pathname, c.to)))
}

export function DesktopNav() {
  const location = useLocation()
  const reducedMotion = useReducedMotion()
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setOpenGroup(null)
  }, [location.pathname])

  useEffect(() => {
    if (!openGroup) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenGroup(null)
    }
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenGroup(null)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [openGroup])

  return (
    <nav ref={navRef} className="ml-auto hidden items-center gap-6 xl:flex" aria-label="主导航">
      {navTree.map((group, index) => {
        const hasChildren = Boolean(group.children?.length)
        const active = groupActive(location.pathname, group)
        const opened = hasChildren && openGroup === group.label
        const alignRight = index === navTree.length - 1
        return (
          <div
            key={group.label}
            className="relative"
            onMouseEnter={() => hasChildren && setOpenGroup(group.label)}
            onMouseLeave={() => hasChildren && setOpenGroup((cur) => (cur === group.label ? null : cur))}
          >
            <div className="flex items-center">
              <NavLink
                to={group.to}
                end={group.to === '/'}
                className={cn(
                  'relative py-1 text-sm transition-colors',
                  active ? 'text-salt-50' : 'text-salt-300 hover:text-salt-50',
                )}
              >
                {({ isActive }) => (
                  <>
                    {(isActive || (hasChildren && active)) && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute inset-x-0 -bottom-px h-0.5 bg-amber-500"
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                      />
                    )}
                    {group.label}
                  </>
                )}
              </NavLink>
              {hasChildren && (
                <button
                  type="button"
                  aria-label={`展开${group.label}子菜单`}
                  aria-expanded={opened}
                  aria-haspopup="true"
                  onClick={() => setOpenGroup((cur) => (cur === group.label ? null : group.label))}
                  className="ml-1 flex items-center text-salt-500 transition-colors hover:text-amber-300"
                >
                  <ChevronDown className={cn('size-3.5 transition-transform', opened && 'rotate-180 text-amber-400')} />
                </button>
              )}
            </div>

            <AnimatePresence>
              {opened && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: reducedMotion ? 0 : 0.15, ease: 'easeOut' }}
                  className={cn(
                    'absolute top-full z-50 pt-3',
                    alignRight ? 'right-0' : 'left-1/2 -translate-x-1/2',
                  )}
                >
                  <div className="w-64 border border-wharf-600 bg-wharf-950 shadow-xl shadow-black/40">
                    <div className="border-b border-wharf-700 px-4 py-2.5">
                      <span className="sign-kicker text-[11px] text-amber-400/90">
                        CHART {group.code} / {group.label}
                      </span>
                    </div>
                    <ul className="p-1.5">
                      {group.children?.map((child) => {
                        const childActive = isPathActive(location.pathname, child.to)
                        return (
                          <li key={child.to}>
                            <NavLink
                              to={child.to}
                              end={child.to === '/minecraft'}
                              onClick={() => setOpenGroup(null)}
                              className={cn(
                                'block border-l-2 px-3 py-2 transition-colors',
                                childActive
                                  ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                                  : 'border-transparent text-salt-200 hover:border-amber-500/60 hover:bg-wharf-800/70 hover:text-amber-200',
                              )}
                            >
                              <div className="flex items-baseline gap-2">
                                {child.code && (
                                  <span className="font-num text-[11px] text-amber-600 tabular-nums">{child.code}</span>
                                )}
                                <span className="text-sm">{child.label}</span>
                              </div>
                              {child.desc && <p className="mt-0.5 line-clamp-1 text-[11px] text-salt-500">{child.desc}</p>}
                            </NavLink>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </nav>
  )
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation()
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const current = navTree.find((g) => groupActive(location.pathname, g))
    setExpanded(current?.children?.length ? current.label : null)
  }, [open, location.pathname])

  if (!open) return null

  return (
    <nav className="border-t border-wharf-600 bg-wharf-950 px-5 py-3 xl:hidden" aria-label="移动导航">
      {navTree.map((group) => {
        const hasChildren = Boolean(group.children?.length)
        const active = groupActive(location.pathname, group)
        const isExpanded = expanded === group.label
        return (
          <div key={group.label}>
            <div className={cn('flex items-center border-l-2', active ? 'border-amber-500' : 'border-transparent')}>
              <NavLink
                to={group.to}
                end={group.to === '/'}
                onClick={onClose}
                className={cn(
                  'flex flex-1 items-center gap-3 px-3 py-2.5 text-sm',
                  active ? 'text-salt-50' : 'text-salt-300',
                )}
              >
                <span className="font-num text-xs text-amber-400">{group.code}</span>
                {group.label}
              </NavLink>
              {hasChildren && (
                <button
                  type="button"
                  aria-label={`${isExpanded ? '收起' : '展开'}${group.label}子菜单`}
                  aria-expanded={isExpanded}
                  onClick={() => setExpanded((cur) => (cur === group.label ? null : group.label))}
                  className="px-3 py-2.5 text-salt-500 transition-colors hover:text-amber-300"
                >
                  <ChevronDown className={cn('size-4 transition-transform', isExpanded && 'rotate-180 text-amber-400')} />
                </button>
              )}
            </div>
            {hasChildren && isExpanded && (
              <ul className="mb-1 ml-6 border-l border-wharf-600 pl-2">
                {group.children?.map((child) => {
                  const childActive = isPathActive(location.pathname, child.to)
                  return (
                    <li key={child.to}>
                      <NavLink
                        to={child.to}
                        end={child.to === '/minecraft'}
                        onClick={onClose}
                        className={cn(
                          'block px-3 py-2 text-sm transition-colors',
                          childActive ? 'text-amber-300' : 'text-salt-300 hover:text-amber-300',
                        )}
                      >
                        {child.label}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </nav>
  )
}
