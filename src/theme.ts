import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
type Preference = Theme | 'system'

const KEY = 'harbor-theme'
const listeners = new Set<() => void>()
const lightQuery = () => window.matchMedia('(prefers-color-scheme: light)')

function readPreference(): Preference {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage disabled */
  }
  return 'system'
}

function resolve(pref: Preference): Theme {
  return pref === 'system' ? (lightQuery().matches ? 'light' : 'dark') : pref
}

let preference: Preference = 'system'
let current: Theme = 'dark'

function apply() {
  current = resolve(preference)
  const root = document.documentElement
  root.dataset.theme = current
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', current === 'light' ? '#f4efe5' : '#161310')
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

if (typeof window !== 'undefined') {
  preference = readPreference()
  apply()
  lightQuery().addEventListener('change', () => {
    if (preference === 'system') apply()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      preference = readPreference()
      apply()
    }
  })
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => 'dark',
  )
}

export function toggleTheme() {
  preference = current === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem(KEY, preference)
  } catch {
    /* storage disabled */
  }
  apply()
}
