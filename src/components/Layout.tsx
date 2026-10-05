import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import PwaPrompts from './PwaPrompts'
import SiteFooter from './SiteFooter'
import SiteHeader from './SiteHeader'

export default function Layout() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // On page change, start at the top and move focus to main so screen readers
  // announce the new page instead of staying on the link that was clicked.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} ref={main} className="site-main">
        <Outlet />
      </main>
      <SiteFooter />
      <PwaPrompts />
    </>
  )
}
