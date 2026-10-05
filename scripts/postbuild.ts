// GitHub Pages has no SPA rewrites. Give every codelab its own index.html so deep
// links return 200, and use the same shell as 404.html for anything else.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { CodelabSummary } from '../src/lib/types.ts'

const DIST = resolve(import.meta.dirname, '..', 'dist')
const shell = join(DIST, 'index.html')
if (!existsSync(shell)) throw new Error('dist/index.html is missing. Run vite build first.')

const index = JSON.parse(readFileSync(join(DIST, 'data', 'index.json'), 'utf8')) as CodelabSummary[]
for (const { id } of index) {
  mkdirSync(join(DIST, id), { recursive: true })
  copyFileSync(shell, join(DIST, id, 'index.html'))
}
copyFileSync(shell, join(DIST, '404.html'))
console.log(`postbuild  wrote ${index.length} codelab shell(s) and 404.html`)
