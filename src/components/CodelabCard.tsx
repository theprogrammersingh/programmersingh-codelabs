import { Link } from 'react-router'
import { formatMinutes, isoDate } from '../lib/format'
import type { Progress } from '../lib/progress'
import type { CodelabSummary } from '../lib/types'
import { pad } from '../lib/useCodelabStep'
import './CodelabCard.scss'

interface Props {
  codelab: CodelabSummary
  progress?: Progress
}

export default function CodelabCard({ codelab, progress }: Props) {
  const { id, title, summary, author, categories, status, updated, totalMinutes, stepCount } = codelab
  const headingId = `card-${id}`

  let action = { label: 'Start', to: `/${id}#1`, note: '' }
  if (progress?.done) action = { label: 'Start over', to: `/${id}#1`, note: 'completed' }
  else if (progress) action = { label: 'Resume', to: `/${id}#${progress.step}`, note: `at step ${pad(progress.step)}` }

  return (
    <article className="card codelab-card" aria-labelledby={headingId}>
      <p className="eyebrow">
        <time dateTime={updated}>{isoDate(updated)}</time>
        {status && <span>{status.toLowerCase()}</span>}
      </p>
      <h3 id={headingId}>
        <Link to={`/${id}`} className="codelab-card__title">
          {title}
        </Link>
      </h3>
      {summary && <p className="codelab-card__summary">{summary}</p>}
      <dl className="codelab-card__meta">
        <div>
          <dt>time</dt>
          <dd>{formatMinutes(totalMinutes)}</dd>
        </div>
        <div>
          <dt>steps</dt>
          <dd>{stepCount}</dd>
        </div>
        {author && (
          <div>
            <dt>by</dt>
            <dd>{author}</dd>
          </div>
        )}
      </dl>
      {categories.length > 0 && (
        <ul className="tag-list" aria-label="Categories">
          {categories.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <div className="codelab-card__foot">
        <Link to={action.to} className="btn" aria-describedby={headingId}>
          {action.label}
        </Link>
        {action.note && (
          <span className="codelab-card__status">
            <span className={progress?.done ? 'marker marker--done' : 'marker'} aria-hidden="true" />
            {action.note}
          </span>
        )}
      </div>
    </article>
  )
}
