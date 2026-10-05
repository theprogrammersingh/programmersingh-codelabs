// Renders the PNG app icons from public/favicon.svg. Run once after changing the mark:
//   node scripts/icons.ts

import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const PUBLIC = resolve(import.meta.dirname, '..', 'public')
const svg = readFileSync(join(PUBLIC, 'favicon.svg'))

// The maskable variant shrinks the mark into the inner 80% safe zone on a full-bleed square.
const maskable = Buffer.from(
  readFileSync(join(PUBLIC, 'favicon.svg'), 'utf8')
    .replace('rx="6"', 'rx="0"')
    .replace(/<text[^>]*>/, (tag) => tag.replace(/font-size="\d+"/, 'font-size="18"')),
)

const jobs: [Buffer, number, string][] = [
  [svg, 180, 'apple-touch-icon.png'],
  [svg, 192, 'icon-192.png'],
  [svg, 512, 'icon-512.png'],
  [maskable, 512, 'icon-maskable-512.png'],
]

for (const [source, size, name] of jobs) {
  await sharp(source, { density: 1200 }).resize(size, size).png().toFile(join(PUBLIC, name))
  console.log(`icons  ${name}`)
}
