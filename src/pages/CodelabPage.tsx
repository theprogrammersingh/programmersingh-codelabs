import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { NotFoundError, useCodelab } from '../lib/data'
import { formatMinutes } from '../lib/format'
import { getProgress, markDone } from '../lib/progress'
import type { Codelab } from '../lib/types'
import { pad, useCodelabStep } from '../lib/useCodelabStep'
import NotFound from './NotFound'
import './CodelabPage.scss'

export default function CodelabPage() {
  const { id = '' } = useParams()
  const codelab = useCodelab(id)

  if (codelab.status === 'error') {
    if (codelab.error instanceof NotFoundError || !/^[a-z0-9-]+$/.test(id)) return <NotFound what="codelab" />
    return (
      <header className="container page-header">
        <p className="eyebrow">// {id}</p>
        <h1>Couldn't load this codelab</h1>
        <p className="page-header__lede">
          {codelab.error.message}. If you're offline, open it once while connected and it'll be available offline
          after that.
        </p>
      </header>
    )
  }

  if (codelab.status === 'loading') {
    return (
      <div className="container page-header">
        <p className="eyebrow">// {id}</p>
        <p className="codelab__loading">Loading steps.</p>
      </div>
    )
  }

  return <Player codelab={codelab.data} />
}

function Player({ codelab }: { codelab: Codelab }) {
  // JSON cached by an older build has no downloads field.
  const { id, title, steps, downloads = {} } = codelab
  const step = useCodelabStep(id, steps.length)
  const current = steps[step - 1]
  const isLast = step === steps.length
  const visited = getProgress(id)?.visited ?? []
  const minutesLeft = steps.slice(step - 1).reduce((sum, s) => sum + s.minutes, 0)

  const navigate = useNavigate()
  const heading = useRef<HTMLHeadingElement>(null)
  const [stepsOpen, setStepsOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  // Close the mobile step list whenever the step changes.
  const [lastStep, setLastStep] = useState(step)
  if (step !== lastStep) {
    setLastStep(step)
    setStepsOpen(false)
  }

  useEffect(() => {
    document.title = `${current?.title ?? title} · ${title}`
  }, [current, title])

  // On step change, bring the new step's heading into view and focus.
  const firstStep = useRef(true)
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false
      return
    }
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }, [step])

  const onContentClick = async (e: MouseEvent<HTMLDivElement>) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('.code__copy')
    const code = button?.closest('.code')?.querySelector('code')
    if (!button || !code) return
    try {
      await navigator.clipboard.writeText(code.textContent ?? '')
      button.textContent = 'copied'
      button.dataset.copied = ''
      setAnnouncement('Code copied to clipboard')
    } catch {
      button.textContent = 'copy failed'
      setAnnouncement('Copy failed. Select the code and copy it manually.')
    }
    window.setTimeout(() => {
      button.textContent = 'copy'
      delete button.dataset.copied
      setAnnouncement('')
    }, 1600)
  }

  const finish = () => {
    markDone(id)
    navigate('/')
  }

  if (!current) return <NotFound what="step" />

  return (
    <div className="container codelab">
      <header className="codelab__head">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb">
            <li>
              <Link to="/">codelabs</Link>
            </li>
            <li aria-current="page">{id}</li>
          </ol>
        </nav>
        <h1 className="codelab__title">{title}</h1>
        <p className="codelab__meta">
          <span>{formatMinutes(codelab.totalMinutes)} total</span>
          <span>{formatMinutes(minutesLeft)} left</span>
          <span>
            step {pad(step)} of {pad(steps.length)}
          </span>
          {downloads.starter && (
            <a href={downloads.starter} download={`${id}-starter.zip`}>
              starter.zip
            </a>
          )}
          {downloads.solution && (
            <a href={downloads.solution} download={`${id}-solution.zip`}>
              solution.zip
            </a>
          )}
        </p>
        <progress className="codelab__progress" max={steps.length} value={step} aria-label="Progress">
          {step} of {steps.length}
        </progress>
      </header>

      <div className="codelab__body">
        <nav className="codelab__steps" aria-label="Steps">
          <button
            type="button"
            className="codelab__steps-toggle"
            aria-expanded={stepsOpen}
            aria-controls="codelab-step-list"
            onClick={() => setStepsOpen((v) => !v)}
          >
            <span>
              steps · {pad(step)}/{pad(steps.length)}
            </span>
            <span className="codelab__steps-marker" aria-hidden="true">
              {stepsOpen ? '[−]' : '[+]'}
            </span>
          </button>
          <ol id="codelab-step-list" className="step-list" data-open={stepsOpen}>
            {steps.map((s, i) => {
              const n = i + 1
              const state = n === step ? 'current' : visited.includes(n) ? 'visited' : 'todo'
              return (
                <li key={n}>
                  <a
                    href={`#${n}`}
                    className="step-list__link"
                    data-state={state}
                    aria-current={n === step ? 'step' : undefined}
                  >
                    <span className="step-list__num">{pad(n)}</span>
                    <span className="step-list__title">{s.title}</span>
                    <span className="step-list__min">{s.minutes}m</span>
                  </a>
                </li>
              )
            })}
          </ol>
        </nav>

        <article className="codelab__step" aria-labelledby="step-heading">
          <h2 id="step-heading" className="section-heading codelab__step-heading" tabIndex={-1} ref={heading}>
            <span className="section-heading__hash">{pad(step)} —</span> {current.title}
          </h2>

          {/* Trusted HTML: rendered at build time from the owner's codelabs repo. */}
          <div
            className="prose codelab-content"
            onClick={onContentClick}
            dangerouslySetInnerHTML={{ __html: current.html }}
          />

          <nav className="codelab__controls" aria-label="Step navigation">
            {step > 1 ? (
              <a href={`#${step - 1}`} className="btn btn--quiet" rel="prev">
                Back
              </a>
            ) : (
              <span />
            )}
            {isLast ? (
              <button type="button" className="btn" onClick={finish}>
                Done
              </button>
            ) : (
              <a href={`#${step + 1}`} className="btn" rel="next">
                Next
                <span className="sr-only">: {steps[step].title}</span>
              </a>
            )}
          </nav>

          <p className="codelab__feedback">
            Found a problem in this step? <a href={codelab.feedbackLink}>Open an issue</a>.
          </p>
        </article>
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
