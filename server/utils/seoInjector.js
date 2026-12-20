import mongoose from 'mongoose'
import Product from '../models/Product.js'
import { escapeRegex } from '../middleware/securityMiddleware.js'

const BRAND_NAME = 'Aurelia Market'
const PRIVATE_PREFIXES = [
  '/admin',
  '/cart',
  '/checkout',
  '/orders',
  '/profile',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/wishlist',
  '/payment-success',
  '/search'
]

const escHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const safeJsonLd = (obj) =>
  JSON.stringify(obj).replace(/<\/script/gi, '<\\/script')

export const getPublicOrigin = (req) => {
  const configured = (process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '')
  if (configured) return configured
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http'
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5000'
  return `${proto}://${host}`
}

export const buildRobotsTxt = (origin) => [
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /cart',
  'Disallow: /checkout',
  'Disallow: /orders',
  'Disallow: /profile',
  'Disallow: /login',
  'Disallow: /register',
  'Disallow: /forgot-password',
  'Disallow: /reset-password',
  'Disallow: /wishlist',
  'Disallow: /payment-success',
  'Disallow: /search',
  'Disallow: /api/',
  '',
  `Sitemap: ${origin}/sitemap.xml`,
  ''
].join('\n')

export const buildSitemapXml = async (origin) => {
  const [products, categories] = await Promise.all([
    Product.find({}).select('_id updatedAt createdAt').lean(),
    Product.distinct('category')
  ])

  const urls = [
    { loc: `${origin}/`, lastmod: new Date().toISOString() },
    { loc: `${origin}/products`, lastmod: new Date().toISOString() },
    { loc: `${origin}/categories`, lastmod: new Date().toISOString() }
  ]

  for (const cat of categories.filter(Boolean).sort()) {
    urls.push({
      loc: `${origin}/category/${encodeURIComponent(cat)}`,
      lastmod: new Date().toISOString()
    })
  }

  for (const p of products) {
    const dt = p.updatedAt || p.createdAt || new Date()
    urls.push({
      loc: `${origin}/product/${p._id}`,
      lastmod: new Date(dt).toISOString()
    })
  }

  const itemsXml = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escHtml(u.loc)}</loc>\n    <lastmod>${escHtml(u.lastmod)}</lastmod>\n  </url>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itemsXml}\n</urlset>\n`
}

export const injectSeoIntoHtml = async (htmlTemplate, req) => {
  const origin = getPublicOrigin(req)
  const pathname = req.path || '/'
  const isPrivate = PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

  let status = 200
  let title = `${BRAND_NAME} | Interactive 3D E-Commerce Showcase`
  let description =
    'Explore electronics, audio, wearables, and everyday essentials with interactive 3D concept previews, fast search, and transparent pricing.'
  let canonical = `${origin}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`
  let ogImage = `${origin}/models/posters/headphones.png`
  let robots = isPrivate ? 'noindex, nofollow' : 'index, follow'
  const schemas = []

  if (pathname === '/') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BRAND_NAME,
      url: `${origin}/`,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    })
  } else if (pathname.startsWith('/product/')) {
    const id = pathname.split('/')[2] || ''
    if (!mongoose.Types.ObjectId.isValid(id)) {
      status = 404
      title = `Product Not Found | ${BRAND_NAME}`
      robots = 'noindex, nofollow'
    } else {
      const product = await Product.findById(id).lean()
      if (!product) {
        status = 404
        title = `Product Not Found | ${BRAND_NAME}`
        robots = 'noindex, nofollow'
      } else {
        const pTitle = product.title || product.name
        title = `${pTitle} | ${BRAND_NAME}`
        const rawDesc = String(product.description || '').replace(/\s+/g, ' ').trim()
        description = `${rawDesc.slice(0, 120)}${rawDesc.length > 120 ? '...' : ''} Priced at INR ${product.price}.`
        const rawImg = product.image || product.images?.[0] || ''
        ogImage = rawImg.startsWith('http') ? rawImg : rawImg ? `${origin}${rawImg}` : ogImage

        const productSchema = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: pTitle,
          description: rawDesc,
          image: [ogImage],
          sku: String(product._id),
          brand: { '@type': 'Brand', name: product.brand || BRAND_NAME },
          category: product.category,
          offers: {
            '@type': 'Offer',
            url: canonical,
            priceCurrency: 'INR',
            price: Number(product.price || 0).toFixed(2),
            availability: (product.stock || 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition'
          }
        }
        if ((product.numReviews || 0) > 0 && (product.averageRating || 0) > 0) {
          productSchema.aggregateRating = {
            '@type': 'AggregateRating',
            ratingValue: Number(product.averageRating).toFixed(1),
            reviewCount: product.numReviews
          }
        }
        schemas.push(productSchema)
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: product.category || 'Catalog',
              item: `${origin}/category/${encodeURIComponent(product.category || 'Electronics')}`
            },
            { '@type': 'ListItem', position: 3, name: pTitle, item: canonical }
          ]
        })
      }
    }
  } else if (pathname.startsWith('/category/')) {
    const cat = decodeURIComponent(pathname.split('/')[2] || '')
    title = `${cat} Products | ${BRAND_NAME}`
    description = `Browse ${cat} products with verified stock availability, pricing in INR, and interactive 3D concept previews where available.`
    const catProducts = await Product.find({ category: new RegExp(`^${escapeRegex(cat)}$`, 'i') })
      .select('_id title name')
      .limit(20)
      .lean()
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${cat} Products`,
      url: canonical,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: catProducts.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${origin}/product/${p._id}`,
          name: p.title || p.name
        }))
      }
    })
  } else if (isPrivate) {
    title = `${BRAND_NAME} Account & Checkout`
    description = `Private account, cart, checkout, or administration screen on ${BRAND_NAME}.`
  }

  const metaTags = [
    `<title>${escHtml(title)}</title>`,
    `<meta name="description" content="${escHtml(description)}" />`,
    `<meta name="robots" content="${escHtml(robots)}" />`,
    `<link rel="canonical" href="${escHtml(canonical)}" />`,
    `<meta property="og:site_name" content="${escHtml(BRAND_NAME)}" />`,
    `<meta property="og:type" content="${pathname.startsWith('/product/') ? 'product' : 'website'}" />`,
    `<meta property="og:title" content="${escHtml(title)}" />`,
    `<meta property="og:description" content="${escHtml(description)}" />`,
    `<meta property="og:url" content="${escHtml(canonical)}" />`,
    `<meta property="og:image" content="${escHtml(ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escHtml(title)}" />`,
    `<meta name="twitter:description" content="${escHtml(description)}" />`,
    ...schemas.map((s) => `<script type="application/ld+json">${safeJsonLd(s)}</script>`)
  ].join('\n    ')

  const cleaned = htmlTemplate.replace(/<title>[\s\S]*?<\/title>/i, '')
  const html = cleaned.replace('</head>', `    ${metaTags}\n  </head>`)
  return { status, html }
}
