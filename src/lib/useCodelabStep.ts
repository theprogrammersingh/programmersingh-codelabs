import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { getProgress, recordVisit } from './progress'

/**
 * The current step lives in the URL hash, 1-based, like Google codelabs: /<id>/#4.
 * With no hash, the viewer resumes where they left off.
 */
export function useCodelabStep(id: string, stepCount: number): number {
  const { hash } = useLocation()

  const fromHash = Number.parseInt(hash.replace('#', ''), 10)
  const requested = Number.isNaN(fromHash) ? (getProgress(id)?.step ?? 1) : fromHash
  const step = stepCount > 0 ? Math.min(Math.max(requested, 1), stepCount) : 1

  useEffect(() => {
    if (stepCount > 0) recordVisit(id, step)
  }, [id, step, stepCount])

  return step
}

export const pad = (n: number) => String(n).padStart(2, '0')
