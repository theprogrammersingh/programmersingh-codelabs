// Values shared by vite.config.ts, the build scripts and the app.

/** Public path the site is served from. The custom domain serves it from the root. */
export const BASE_PATH = normalizeBase(process.env.BASE_PATH ?? '/')

export const CODELABS_REPO = 'theprogrammersingh/codelabs'

function normalizeBase(base: string): string {
  const withLead = base.startsWith('/') ? base : `/${base}`
  return withLead.endsWith('/') ? withLead : `${withLead}/`
}
