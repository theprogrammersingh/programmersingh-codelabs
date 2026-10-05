// Per-viewer progress through each codelab, kept in localStorage. Storage can be
// missing or throw (private mode, blocked site data), so every access is guarded.

export interface Progress {
  /** 1-based step the viewer was last on. */
  step: number
  /** 1-based steps the viewer has opened. */
  visited: number[]
  done: boolean
}

const KEY = 'codelabs.progress.v1'

function readAll(): Record<string, Progress> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, Progress>) : {}
  } catch {
    return {}
  }
}

function writeAll(all: Record<string, Progress>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Progress is a convenience. Losing it is fine.
  }
}

export function getProgress(id: string): Progress | undefined {
  return readAll()[id]
}

export function getAllProgress(): Record<string, Progress> {
  return readAll()
}

export function recordVisit(id: string, step: number) {
  const all = readAll()
  const prev = all[id] ?? { step, visited: [], done: false }
  const visited = prev.visited.includes(step) ? prev.visited : [...prev.visited, step].sort((a, b) => a - b)
  all[id] = { ...prev, step, visited }
  writeAll(all)
}

export function markDone(id: string) {
  const all = readAll()
  const prev = all[id] ?? { step: 1, visited: [], done: false }
  all[id] = { ...prev, done: true }
  writeAll(all)
}
