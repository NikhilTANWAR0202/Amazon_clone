// Self-contained preview. No database or application server needed to view it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const origin = new URL(process.env.STOREFRONT_URL || 'https://nest-store-3hik.onrender.com').origin
const manifest = JSON.parse(readFileSync(resolve(root, 'assets/products/library_manifest.json')))
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const cards = manifest.map(({ title, category, urls }) => {
  const image = readFileSync(resolve(root, '.' + urls.renderPerspective)).toString('base64')
  return `<a class="card" href="${origin}/products?q=${encodeURIComponent(title)}">
    <img alt="" src="data:image/webp;base64,${image}"><small>${escape(category)}</small>
    <strong>${escape(title)}</strong><span>View in store ↗</span></a>`
})
const page = readFileSync(resolve(root, 'scripts/preview.html'), 'utf8')
  .replaceAll('{{origin}}', origin).replace('{{products}}', cards.join('\n'))
mkdirSync(resolve(root, 'preview-dist'), { recursive: true })
writeFileSync(resolve(root, 'preview-dist/index.html'), page)
