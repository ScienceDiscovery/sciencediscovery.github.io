import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'parse5'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const failures = []
function allFiles(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? allFiles(join(path, entry.name)) : [join(path, entry.name)])
}
function visibleText(node, hidden = false) {
  if (['pre', 'code', 'script', 'style'].includes(node.tagName)) hidden = true
  if (node.nodeName === '#text') return hidden ? '' : node.value
  return (node.childNodes ?? []).map(child => visibleText(child, hidden)).join(' ')
}
const pages = new Map()
function visit(node, fn) {
  fn(node)
  for (const child of node.childNodes ?? []) visit(child, fn)
}
for (const path of allFiles(dist).filter(path => path.endsWith('.html'))) {
  const html = readFileSync(path, 'utf8')
  const doc = parse(html)
  const ids = new Set(), links = []
  visit(doc, node => {
    const attrs = Object.fromEntries((node.attrs ?? []).map(attr => [attr.name, attr.value]))
    if (attrs.id) ids.add(attrs.id)
    if (node.tagName === 'a' && attrs.href) links.push(attrs.href)
    if (node.tagName === 'img' && attrs.src) links.push(attrs.src)
    if (node.tagName === 'script' && attrs.src) links.push(attrs.src)
    if (node.tagName === 'link' && attrs.href) links.push(attrs.href)
  })
  // Code samples and external URLs legitimately contain paths such as /api/.../resources/...
  // and /reference/resources/...; only scan rendered prose for private filesystem paths.
  const prose = visibleText(doc).replace(/https?:\/\/\S+/g, '')
  if (/\/resources\/|\/home\/|\/Users\//i.test(prose)) failures.push(`Private reference in ${path.slice(dist.length)}`)
  pages.set(path, { ids, links })
}
let checked = 0
for (const [path, { links }] of pages) for (const href of links) {
  const url = new URL(href, `https://site.test${path.slice(dist.length)}`)
  if (url.origin !== 'https://site.test') continue
  const pathname = decodeURIComponent(url.pathname)
  const target = join(dist, pathname.endsWith('/') ? `${pathname}index.html` : pathname)
  checked++
  if (!existsSync(target)) failures.push(`${path.slice(dist.length)} → missing ${href}`)
  else if (url.hash && pages.has(target) && !pages.get(target).ids.has(decodeURIComponent(url.hash.slice(1)))) failures.push(`${path.slice(dist.length)} → missing anchor ${href}`)
}
if (failures.length) {
  console.error([...new Set(failures)].join('\n'))
  process.exitCode = 1
} else console.log(`Verified ${pages.size} HTML pages, ${checked} local links/assets.`)
