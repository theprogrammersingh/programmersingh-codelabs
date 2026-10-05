import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { CODELABS_REPO_URL } from '../lib/site'
import BrandMark from './BrandMark'
import './SiteHeader.scss'

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // Close the drawer on route change and on Escape.
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const close = () => setOpen(false)

  return (
    <header className="site-header">
      <div className="container site-header__bar">
        <BrandMark />
        <button
          type="button"
          className="site-header__toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <span className="site-header__bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
        <nav id="site-nav" aria-label="Primary" className="site-nav" data-open={open}>
          <ul>
            <li>
              <NavLink to="/" end onClick={close}>
                codelabs
              </NavLink>
            </li>
            <li>
              <a href={CODELABS_REPO_URL} onClick={close}>
                source
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
