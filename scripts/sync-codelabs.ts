// Turns the claat markdown sources in the codelabs repo into JSON the app can fetch.
//
//   CODELABS_DIR=path/to/checkout node scripts/sync-codelabs.ts
//
// Without CODELABS_DIR the repo is cloned (or pulled) into .cache/codelabs.
// Output goes to public/data/, which is gitignored and rebuilt on every run.

import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import hljs from 'highlight.js'
import { Marked, type Token, type Tokens, type TokensList } from 'marked'
import { BASE_PATH, CODELABS_REPO } from '../site.config.ts'
import type { Codelab, CodelabStep, CodelabSummary } from '../src/lib/types.ts'

const ROOT = resolve(import.meta.dirname, '..')
const OUT_DIR = join(ROOT, 'public', 'data')
const CACHE_DIR = join(ROOT, '.cache', 'codelabs')

let warnings = 0
const warn = (msg: string) => {
  warnings++
  console.warn(`  warn  ${msg}`)
}

function git(args: string[], cwd?: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

function resolveSourceDir(): string {
  if (process.env.CODELABS_DIR) return resolve(process.env.CODELABS_DIR)

  if (existsSync(join(CACHE_DIR, '.git'))) {
    try {
      git(['pull', '--ff-only', '--quiet'], CACHE_DIR)
    } catch {
      warn('git pull failed, using the cached checkout as is')
    }
  } else {
    mkdirSync(join(ROOT, '.cache'), { recursive: true })
    git(['clone', '--quiet', `https://github.com/${CODELABS_REPO}.git`, CACHE_DIR])
  }
  return CACHE_DIR
}

function parseMetadata(source: string): { meta: Record<string, string>; body: string } {
  const lines = source.split('\n')
  const meta: Record<string, string> = {}
  let i = 0
  for (; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim() === '') break
    const match = /^([\w ]+?):\s*(.*)$/.exec(line)
    if (!match) break
    meta[match[1].trim().toLowerCase()] = match[2].trim()
  }
  return { meta, body: lines.slice(i).join('\n') }
}

function parseDuration(value: string): number {
  const parts = value.split(':').map(Number)
  if (parts.some(Number.isNaN)) return 0
  const [h, m, s] = parts.length === 3 ? parts : [0, ...parts, 0].slice(-3)
  return Math.round(h * 60 + m + s / 60)
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const isRelative = (href: string) => !/^([a-z]+:|\/|#)/i.test(href)

function createMarked(id: string): Marked {
  const marked = new Marked({ gfm: true })
  marked.use({
    renderer: {
      code({ text, lang }) {
        const language = (lang ?? '').trim().split(/\s+/)[0].toLowerCase()
        const highlighted =
          language && hljs.getLanguage(language)
            ? hljs.highlight(text, { language, ignoreIllegals: true }).value
            : escapeHtml(text)
        return (
          `<figure class="code">` +
          `<figcaption class="code__bar"><span class="code__lang">${escapeHtml(language || 'text')}</span>` +
          `<button type="button" class="code__copy">copy</button></figcaption>` +
          `<pre><code class="hljs">${highlighted}</code></pre></figure>\n`
        )
      },
      image({ href, title, text }) {
        const src = isRelative(href) ? `${BASE_PATH}data/${id}/${href.replace(/^\.\//, '')}` : href
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(text)}"${titleAttr} loading="lazy">`
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens)
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
        const external = /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : ''
        return `<a href="${escapeHtml(href)}"${titleAttr}${external}>${inner}</a>`
      },
      html({ text }) {
        return text
          .replace(
            /<aside class="positive">/g,
            '<aside class="callout callout--positive"><span class="callout__label">note</span>',
          )
          .replace(
            /<aside class="negative">/g,
            '<aside class="callout callout--negative"><span class="callout__label">watch out</span>',
          )
          .replace(/<a href="(https?:[^"]+)">/g, '<a href="$1" target="_blank" rel="noopener">')
      },
    },
  })
  return marked
}

// claat download buttons wrap a markdown link in raw HTML, which marked leaves unparsed.
const transformButtons = (md: string) =>
  md.replace(
    /<button>\s*\[([^\]]+)\]\(([^)\s]+)\)\s*<\/button>/g,
    (_, label: string, url: string) => `<a class="btn" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`,
  )

const plainText = (inline: string) => inline.replace(/`([^`]*)`/g, '$1').replace(/[*_]/g, '')

function parseCodelab(folder: string, sourceDir: string): Codelab | null {
  const file = join(sourceDir, folder, `${folder}.md`)
  const { meta, body } = parseMetadata(readFileSync(file, 'utf8'))

  const id = meta.id ?? ''
  if (id !== folder) throw new Error(`${folder}: id "${id}" does not match the folder name`)
  if (meta.status?.toLowerCase() === 'hidden') return null

  const marked = createMarked(id)
  const tokens = marked.lexer(transformButtons(body))

  let title = ''
  const steps: CodelabStep[] = []
  let current: { title: string; tokens: Token[] } | null = null

  const flush = () => {
    if (!current) return
    let minutes = 0
    const first = current.tokens.findIndex((t) => t.type !== 'space')
    const durationMatch =
      first >= 0 && current.tokens[first].type === 'paragraph'
        ? /^Duration:\s*([\d:]+)\s*$/i.exec((current.tokens[first] as Tokens.Paragraph).text)
        : null
    if (durationMatch) {
      minutes = parseDuration(durationMatch[1])
      current.tokens.splice(first, 1)
    } else {
      warn(`${id}: step "${current.title}" has no Duration line`)
    }
    const list = Object.assign(current.tokens, { links: tokens.links }) as TokensList
    steps.push({ title: current.title, minutes, html: marked.parser(list) })
  }

  for (const token of tokens) {
    if (token.type === 'heading' && token.depth === 1 && !title) {
      title = plainText(token.text)
    } else if (token.type === 'heading' && token.depth === 2) {
      flush()
      current = { title: plainText(token.text), tokens: [] }
    } else if (current) {
      current.tokens.push(token)
    }
  }
  flush()

  if (!title) warn(`${id}: no "# " title found`)
  if (steps.length === 0) warn(`${id}: no "## " steps found`)

  let updated = ''
  try {
    updated = git(['log', '-1', '--format=%cI', '--', folder], sourceDir)
  } catch {
    // not a git checkout
  }
  if (!updated) updated = statSync(file).mtime.toISOString()

  const split = (value?: string) =>
    (value ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

  return {
    id,
    title: title || id,
    summary: meta.summary ?? '',
    author: meta.author ?? '',
    categories: split(meta.categories).map((c) => c.toLowerCase()),
    environments: split(meta.environments),
    status: meta.status ?? '',
    feedbackLink: meta['feedback link'] ?? `https://github.com/${CODELABS_REPO}/issues`,
    updated,
    totalMinutes: steps.reduce((sum, s) => sum + s.minutes, 0),
    stepCount: steps.length,
    steps,
  }
}

function main() {
  const sourceDir = resolveSourceDir()
  console.log(`sync  reading codelabs from ${sourceDir}`)

  rmSync(OUT_DIR, { recursive: true, force: true })
  mkdirSync(OUT_DIR, { recursive: true })

  const folders = readdirSync(sourceDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .filter((name) => existsSync(join(sourceDir, name, `${name}.md`)))

  const index: CodelabSummary[] = []
  for (const folder of folders) {
    const codelab = parseCodelab(folder, sourceDir)
    if (!codelab) continue

    writeFileSync(join(OUT_DIR, `${codelab.id}.json`), JSON.stringify(codelab))
    const imgDir = join(sourceDir, folder, 'img')
    if (existsSync(imgDir)) cpSync(imgDir, join(OUT_DIR, codelab.id, 'img'), { recursive: true })

    const { steps: _steps, feedbackLink: _f, environments: _e, ...summary } = codelab
    index.push(summary)
    console.log(`sync  ${codelab.id}: ${codelab.stepCount} steps, ${codelab.totalMinutes} min`)
  }

  index.sort((a, b) => b.updated.localeCompare(a.updated))
  writeFileSync(join(OUT_DIR, 'index.json'), JSON.stringify(index))
  console.log(`sync  wrote ${index.length} codelab(s) to public/data${warnings ? `, ${warnings} warning(s)` : ''}`)
}

main()
