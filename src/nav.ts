export interface NavItem {
  to: string
  label: string
  code: string
}

export const siteNav: NavItem[] = [
  { to: '/', label: '首页', code: '00' },
  { to: '/about', label: '关于', code: '01' },
  { to: '/members', label: '成员', code: '02' },
  { to: '/news', label: '新闻', code: '03' },
  { to: '/minecraft', label: '方块世界', code: '04' },
  { to: '/friends', label: '友链', code: '05' },
  { to: '/join', label: '加入', code: '06' },
  { to: '/charter', label: '章程', code: '07' },
  { to: '/guestbook', label: '留言簿', code: '08' },
  { to: '/help', label: '帮助', code: '09' },
  { to: '/status', label: '状态', code: '10' },
  { to: '/gallery', label: '作品墙', code: '11' },
]
