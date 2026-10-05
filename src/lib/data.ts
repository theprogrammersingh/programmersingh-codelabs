import { useEffect, useState } from 'react'
import type { Codelab, CodelabSummary } from './types'

const cache = new Map<string, Promise<unknown>>()

function fetchJson<T>(path: string): Promise<T> {
  let request = cache.get(path) as Promise<T> | undefined
  if (!request) {
    request = fetch(`${import.meta.env.BASE_URL}data/${path}`).then((res) => {
      // Static hosts answer a missing file with a 404 page or the SPA shell, never JSON.
      const isJson = res.headers.get('content-type')?.includes('json')
      if (res.status === 404 || (res.ok && !isJson)) throw new NotFoundError(path)
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
      return res.json() as Promise<T>
    })
    // Don't keep failures around, so a retry after coming back online works.
    request.catch(() => cache.delete(path))
    cache.set(path, request)
  }
  return request
}

export class NotFoundError extends Error {}

export type Loadable<T> =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'ready'; data: T }

function useJson<T>(path: string | null): Loadable<T> {
  const [state, setState] = useState<{ path: string | null; value: Loadable<T> }>({
    path,
    value: { status: 'loading' },
  })

  useEffect(() => {
    if (!path) return
    let active = true
    fetchJson<T>(path).then(
      (data) => active && setState({ path, value: { status: 'ready', data } }),
      (error: Error) => active && setState({ path, value: { status: 'error', error } }),
    )
    return () => {
      active = false
    }
  }, [path])

  return state.path === path ? state.value : { status: 'loading' }
}

export const useCodelabIndex = () => useJson<CodelabSummary[]>('index.json')

// Ids come from the URL, so keep them to the claat id charset before building a path.
export const useCodelab = (id: string) => useJson<Codelab>(/^[a-z0-9-]+$/.test(id) ? `${id}.json` : null)
