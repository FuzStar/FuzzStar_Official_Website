import { NavLink } from 'react-router'

const items = [
  { to: '/minecraft', label: '世界', end: true },
  { to: '/minecraft/news', label: '动态' },
  { to: '/minecraft/changelog', label: '更新日志' },
  { to: '/minecraft/docs', label: '文档' },
  { to: '/minecraft/guide', label: '指令' },
  { to: '/minecraft/join', label: '加入' },
  { to: '/minecraft/rules', label: '规则' },
  { to: '/minecraft/bans', label: '封禁公示' },
]

export function McNav() {
  return (
    <nav className="border-b border-wharf-600 bg-wharf-950" aria-label="方块世界导航">
      <div className="wharf-wide flex items-center gap-6 overflow-x-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative shrink-0 border-b-2 py-3.5 text-sm transition-colors ${
                isActive
                  ? 'border-amber-500 text-salt-50'
                  : 'border-transparent text-salt-300 hover:text-salt-50'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
