import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import CodelabCard from '../components/CodelabCard'
import { useCodelabIndex } from '../lib/data'
import { getAllProgress } from '../lib/progress'
import type { CodelabSummary } from '../lib/types'
import './HomePage.scss'

function matches(codelab: CodelabSummary, query: string, category: string | null): boolean {
  if (category && !codelab.categories.includes(category)) return false
  if (!query) return true
  const haystack = `${codelab.title} ${codelab.summary} ${codelab.categories.join(' ')}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}

export default function HomePage() {
  const index = useCodelabIndex()
  const [params, setParams] = useSearchParams()
  const [progress] = useState(getAllProgress)

  const query = params.get('q') ?? ''
  const category = params.get('category')

  useEffect(() => {
    document.title = 'Codelabs'
  }, [])

  const update = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const all = index.status === 'ready' ? index.data : []
  const visible = all.filter((c) => matches(c, query.trim(), category))

  const categoryCounts = new Map<string, number>()
  for (const c of all) for (const cat of c.categories) categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1)
  const categories = [...categoryCounts].sort(([a], [b]) => a.localeCompare(b))

  return (
    <>
      <header className="container page-header">
        <p className="eyebrow">// workshop material</p>
        <h1>Codelabs</h1>
        <p className="page-header__lede">
          Hands-on labs from workshops I run. Each one takes 30 to 40 minutes and ends with something running on
          your machine, not a pile of half-finished features.
        </p>
      </header>

      <section className="container section home-list" aria-labelledby="all-codelabs">
        <h2 id="all-codelabs" className="section-heading">
          <span className="section-heading__hash" aria-hidden="true">
            ##
          </span>
          All codelabs
          {index.status === 'ready' && (
            <span className="section-heading__ext">
              // {visible.length === all.length ? `${all.length} total` : `${visible.length} of ${all.length}`}
            </span>
          )}
        </h2>

        {index.status === 'ready' && all.length > 0 && (
          <div className="home-filters" role="search">
            <label className="sr-only" htmlFor="codelab-search">
              Search codelabs
            </label>
            <input
              id="codelab-search"
              className="field home-filters__search"
              type="search"
              placeholder="grep title, summary, tags"
              value={query}
              onChange={(e) => update('q', e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            {categories.length > 0 && (
              <ul className="tag-list" aria-label="Filter by category">
                {categories.map(([cat, count]) => (
                  <li key={cat} className="home-filters__tag">
                    <button
                      type="button"
                      className="tag"
                      aria-pressed={category === cat}
                      onClick={() => update('category', category === cat ? null : cat)}
                    >
                      {cat} ({count})
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {index.status === 'loading' && <p className="home-status">Reading the index.</p>}

        {index.status === 'error' && (
          <p className="home-status">
            Couldn't load the list of codelabs ({index.error.message}). Check your connection and reload.
          </p>
        )}

        {index.status === 'ready' && all.length === 0 && (
          <p className="home-status">No codelabs published yet. Check back after the next workshop.</p>
        )}

        {index.status === 'ready' && all.length > 0 && visible.length === 0 && (
          <p className="home-status">
            Nothing matches that.{' '}
            <button type="button" className="see-more" onClick={() => setParams({}, { replace: true })}>
              Clear the filters
            </button>
          </p>
        )}

        {visible.length > 0 && (
          <div className="cards">
            {visible.map((c) => (
              <CodelabCard key={c.id} codelab={c} progress={progress[c.id]} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
