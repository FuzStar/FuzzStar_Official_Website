import raw from './content.generated.json'

export interface Group {
  platform: string
  name: string
  handle: string
  url: string
  note: string
}

export interface RoleGroup {
  title: string
  slots: string
  note: string
  duty: string
  requirement: string
}

export interface Role {
  title: string
  slots: string
  note: string
  duty: string
  requirement: string
  groups: RoleGroup[]
}

export interface SiteContent {
  org: {
    name: string
    nameZh: string
    badge: string
    tagline: string
    intro: string
  }
  url: string
  email: string
  icp: string
  icpUrl: string
  groups: Group[]
  roles: Role[]
  joinLead: string
  recruitNote: string
  recruitForm: { title: string; url: string }
  recruitSteps: { title: string; desc: string }[]
  collaborationLead: string
  collaboration: string
  banner?: { on?: boolean; text: string; link: string }
}

export interface AboutSection {
  title: string
  body: string
}

export interface MemberLink {
  label: string
  url?: string
  value?: string
  icon?: string
}

export interface MemberProject {
  name: string
  role: string
  desc: string
  url: string
}

export interface Member {
  slug: string
  name: string
  avatar: string
  role: string
  bio: string
  motto: string
  joined: string
  tags: string[]
  detail: string
  projects: MemberProject[]
  qq: string
  email: string
  links: MemberLink[]
}

export interface Friend {
  name: string
  url: string
  description: string
  logo: string
  category?: string
}

export interface MinecraftAddress {
  platform: string
  label: string
  host: string
  port: string
  note: string
}

export interface MinecraftAccess {
  title: string
  body: string
}

export interface MinecraftFaq {
  q: string
  a: string
}

export interface MinecraftContent {
  name: string
  lead: string
  status: { java: string }
  addresses: MinecraftAddress[]
  access: MinecraftAccess[]
  about: string
  faq: MinecraftFaq[]
  rules: string
  penalty: string
  joinNote: string
}

export interface GuideEntry {
  cmd: string
  desc: string
}

export interface GuideGroup {
  title: string
  entries: GuideEntry[]
}

export interface GuideSection {
  id: string
  title: string
  lead: string
  groups: GuideGroup[]
  note: string
}

export interface MinecraftGuideContent {
  lead: string
  sections: GuideSection[]
}

export interface ChangelogEntry {
  date: string
  version: string
  title: string
  body: string
  migrate: string
}

export interface ChangelogContent {
  lead: string
  entries: ChangelogEntry[]
}

export interface TimelineMilestone {
  date: string
  title: string
  desc: string
}

export interface TimelineContent {
  milestones: TimelineMilestone[]
}

export interface GalleryWork {
  title: string
  author: string
  image: string
  desc: string
  date: string
}

export interface GalleryResource {
  name: string
  desc: string
  size: string
  date: string
  url: string
}

export interface GalleryContent {
  lead: string
  works: GalleryWork[]
  resources: GalleryResource[]
}


export interface Notice {
  slug: string
  title: string
  date: string
  type: 'notice' | 'article'
  pinned: boolean
  summary: string
  html: string
}

export interface EggsContent {
  konami: string
  typing: { keys: string; text: string }
  paw: string
  night: string
  year: string
  lost: string
  console: string
  comment: string
  captain: string
  burst: string
  light: string
  lighthouse: string
}

export interface McConfig {
  name: string
  nameEn: string
  slogan: string
  eyebrow: string
  intro: string
  seo: { url: string; description: string; keywords: string }
  qq: { group: string; joinUrl: string; note: string }
  blueMapUrl: string
  status: {
    enabled: boolean
    apiBase: string
    queries: Record<string, { host: string; port: number; type: 'java' | 'bedrock' }>
  }
  afdian: { url: string }
  banApi: { base: string }
  footer: { disclaimer: string }
}

export interface McServer {
  id: string
  name: string
  nickname: string
  badge: string
  tone: 'amber' | 'sky' | 'rose'
  address: string
  bedrockPort?: number
  version: string
  tagline: string
  description: string
  features: string[]
  fits: string
  image?: string
  imageAlt?: string
}

export interface McDoc {
  slug: string
  title: string
  description?: string
  section: string
  order: number
  html: string
  toc: { id: string; text: string; level: number }[]
  layout?: string
  faqItems?: { id: string; q: string; html: string }[]
}

export interface McNews {
  slug: string
  title: string
  description?: string
  date: string
  tag: string
  html: string
}

export interface McRules {
  sections: { title: string; items: { title: string; detail: string }[] }[]
  ladder: { level: string; action: string; detail: string }[]
  notice: string
}

export interface McContent {
  config: McConfig
  servers: McServer[]
  rules: McRules
  docs: McDoc[]
  news: McNews[]
}

export const site = raw.site as SiteContent
export const about = raw.about as { lead: string; sections: AboutSection[] }
export const terms = raw.terms as { lead: string; sections: AboutSection[] }
export const charter = raw.charter as {
  title: string
  version: string
  status: string
  updated: string
  html: string
  toc: { id: string; text: string; level: number }[]
}
export const communityRules = raw.communityRules as {
  title: string
  version: string
  author: string
  html: string
  toc: { id: string; text: string; level: number }[]
}
export const members = raw.members as Member[]
export const friends = raw.friends as Friend[]
export const notices = raw.notices as Notice[]
export const eggs = raw.eggs as EggsContent
export const minecraft = raw.minecraft as MinecraftContent
export const minecraftGuide = raw.minecraftGuide as MinecraftGuideContent
export const changelog = raw.changelog as ChangelogContent
export const timeline = raw.timeline as TimelineContent
export const gallery = raw.gallery as GalleryContent
export const mc = raw.mc as McContent
