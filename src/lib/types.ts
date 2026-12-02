// Shared between scripts/sync-codelabs.ts (writer) and the app (reader).

export interface CodelabSummary {
  id: string
  title: string
  summary: string
  author: string
  categories: string[]
  status: string
  /** ISO date of the last commit that touched the codelab folder. */
  updated: string
  totalMinutes: number
  stepCount: number
}

export interface CodelabStep {
  title: string
  minutes: number
  /** Pre-rendered, pre-highlighted HTML. Generated at build time from the owner's repo. */
  html: string
}

/** Public URLs of the zipped starter/ and solution/ folders, when the codelab has them. */
export interface CodelabDownloads {
  starter?: string
  solution?: string
}

export interface Codelab extends CodelabSummary {
  feedbackLink: string
  environments: string[]
  steps: CodelabStep[]
  downloads: CodelabDownloads
}
