import { useEffect } from 'react'
import { Link } from 'react-router'

export default function NotFound({ what = 'page' }: { what?: string }) {
  useEffect(() => {
    document.title = 'Not found · Codelabs'
  }, [])

  return (
    <header className="container page-header">
      <p className="eyebrow">// 404</p>
      <h1>Not here</h1>
      <p className="page-header__lede">
        There's no {what} at this address. It may have been renamed, or the link has a typo.
      </p>
      <p className="page-header__actions">
        <Link to="/" className="see-more">
          Back to all codelabs
        </Link>
      </p>
    </header>
  )
}
