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
  { to: '/community-rules', label: '社群规定', code: '12' },
  { to: '/guestbook', label: '留言簿', code: '08' },
  { to: '/help', label: '帮助', code: '09' },
  { to: '/status', label: '状态', code: '10' },
  { to: '/gallery', label: '作品墙', code: '11' },
]

export interface NavChild {
  to: string
  label: string
  code?: string
  desc?: string
}

export interface NavGroup {
  to: string
  label: string
  code: string
  children?: NavChild[]
}

export const navTree: NavGroup[] = [
  { to: '/', label: '首页', code: '00' },
  {
    to: '/about',
    label: '社区',
    code: '01',
    children: [
      { to: '/about', label: '关于我们', code: '01', desc: '星绒社区是什么、在做的事与联系方式' },
      { to: '/members', label: '成员名册', code: '02', desc: '工作人员与船员档案' },
      { to: '/news', label: '新闻与公告', code: '03', desc: '社区动态、活动安排与招募消息' },
      { to: '/friends', label: '友链与合作', code: '05', desc: '友好社区与合作伙伴' },
      { to: '/gallery', label: '作品与资源', code: '11', desc: '船员绘画、截图与社区资源下载' },
      { to: '/guestbook', label: '夜港留言簿', code: '08', desc: '登录后给夜港留一句话' },
    ],
  },
  {
    to: '/minecraft',
    label: '方块世界',
    code: '04',
    children: [
      { to: '/minecraft', label: '世界总览', code: '04', desc: '生存服、生电服与各玩法世界介绍' },
      { to: '/minecraft/docs', label: '文档中心', desc: '从客户端准备到各服玩法的说明书' },
      { to: '/minecraft/news', label: '星港动态', desc: '版本更新、维护通知与活动记录' },
      { to: '/minecraft/guide', label: '指令教程', desc: '领地、商店、传送等常用指令速查' },
      { to: '/minecraft/changelog', label: '更新日志', desc: '版本迭代与升级提示记录' },
      { to: '/minecraft/rules', label: '服务器规则', desc: '三条红线、分级处罚与举报处理' },
      { to: '/minecraft/join', label: '加入说明', desc: 'Java 版与基岩版连接地址与登录方式' },
      { to: '/minecraft/bans', label: '封禁公示', desc: '当前生效与历史封禁记录查询' },
    ],
  },
  {
    to: '/charter',
    label: '规则',
    code: '07',
    children: [
      { to: '/charter', label: '组织章程', code: '07', desc: '成员身份、部门职责、议事与申诉（草案公示）' },
      { to: '/community-rules', label: '社群管理规定', code: '12', desc: '入群须知、绝对红线、内容分级与处罚申诉' },
      { to: '/terms', label: '社区公约', desc: '几条简短但认真算数的相处约定' },
    ],
  },
  { to: '/join', label: '加入', code: '06' },
  {
    to: '/help',
    label: '帮助',
    code: '09',
    children: [
      { to: '/help', label: '帮助中心', code: '09', desc: '新人上船三步走、常见问题与联系管理组' },
      { to: '/status', label: '服务状态', code: '10', desc: '官网、留言簿、身份与 MC 服务器实时在线情况' },
    ],
  },
]
