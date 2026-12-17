export type NavTheme = 'dark' | 'light'
let current: NavTheme | null = null
export function setNavTheme(t: NavTheme) {
  if (t === current) return
  current = t
  document.documentElement.dataset.nav = t
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', t === 'light' ? '#8c4d35' : '#efe7da')
}
