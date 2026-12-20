import { useEffect } from 'react'

function upsertMeta(attr, key, content) {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!content) {
    tag?.remove()
    return
  }
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    link?.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export default function useSeo({
  title,
  description,
  robots = 'index, follow',
  canonicalPath,
  ogType = 'website',
  ogImage,
  jsonLd = []
}) {
  useEffect(() => {
    if (typeof window === 'undefined') return
    const origin = window.location.origin
    const path = canonicalPath || window.location.pathname
    const canonical = `${origin}${path === '/' ? '/' : path.replace(/\/+$/, '')}`

    if (title) document.title = title
    if (description) upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', robots)
    upsertCanonical(canonical)

    upsertMeta('property', 'og:site_name', 'Aurelia Market')
    upsertMeta('property', 'og:type', ogType)
    if (title) upsertMeta('property', 'og:title', title)
    if (description) upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', canonical)
    if (ogImage) {
      const fullImg = ogImage.startsWith('http') ? ogImage : `${origin}${ogImage}`
      upsertMeta('property', 'og:image', fullImg)
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image')
    if (title) upsertMeta('name', 'twitter:title', title)
    if (description) upsertMeta('name', 'twitter:description', description)

    document.head.querySelectorAll('script[data-seo-jsonld="true"]').forEach((el) => el.remove())
    const list = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : []
    for (const item of list) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-jsonld', 'true')
      script.textContent = JSON.stringify(item)
      document.head.appendChild(script)
    }
  }, [title, description, robots, canonicalPath, ogType, ogImage, JSON.stringify(jsonLd)])
}
