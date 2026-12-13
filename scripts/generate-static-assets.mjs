import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import sharp from 'sharp'

const ROOT = process.cwd()
const MATERIALS_PATH = path.join(ROOT, 'src/data/materials-full.generated.json')
const PUBLIC_DIR = path.join(ROOT, 'public')
const OG_DIR = path.join(PUBLIC_DIR, 'og')
const MANIFEST_PATH = path.join(OG_DIR, '.manifest.json')
const SITE_URL = 'https://aikopilka.pp.ua'

const CATEGORY_MAP = {
  skills: { label: 'Skills и плагины', color: '#34d399' },
  agents: { label: 'Агенты', color: '#a3e635' },
  api: { label: 'API', color: '#fbbf24' },
  local: { label: 'Локальный AI', color: '#fb923c' },
  models: { label: 'Модели', color: '#f472b6' },
  courses: { label: 'Курсы', color: '#c084fc' },
  promo: { label: 'Промокоды и скидки', color: '#2dd4bf' },
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Разбивает заголовок на <= 3 аккуратные строки для карточки 1200x630 */
function wrapLines(text, maxChars = 27, maxLines = 3) {
  const words = text.trim().split(/\s+/)
  const lines = []
  let current = ''

  for (const w of words) {
    const next = current ? `${current} ${w}` : w
    if (next.length <= maxChars) {
      current = next
    } else {
      if (current) lines.push(current)
      current = w
      if (lines.length === maxLines - 1) break
    }
  }

  const usedCount = lines.join(' ').split(/\s+/).filter(Boolean).length
  const remaining = words.slice(usedCount)
  if (lines.length < maxLines && remaining.length > 0) {
    let last = remaining.join(' ')
    if (last.length > maxChars + 2) {
      last = `${last.slice(0, maxChars).trimEnd()}…`
    }
    lines.push(last)
  } else if (lines.length === 0 && current) {
    lines.push(current)
  }
  return lines.slice(0, maxLines)
}

function buildOgSvg({ badge, accent, indexLabel, title, metaLine }) {
  const lines = wrapLines(title, 28, 3)
  const fontSize = lines.length === 3 ? 48 : lines.length === 2 ? 54 : 58
  const startY = lines.length === 3 ? 250 : lines.length === 2 ? 275 : 310
  const lineHeight = fontSize + 14

  const titleSvg = lines
    .map(
      (line, i) =>
        `<text x="84" y="${startY + i * lineHeight}" fill="#f4f4f5" font-family="Noto Sans, Inter, sans-serif" font-size="${fontSize}" font-weight="700">${escapeXml(line)}</text>`
    )
    .join('\n  ')

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#090d0b"/>
      <stop offset="100%" stop-color="#0f1714"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="40" y="40" width="1120" height="550" rx="24" fill="#111614" stroke="#27322d" stroke-width="2"/>
  <rect x="40" y="40" width="1120" height="8" rx="4" fill="${accent}"/>

  <circle cx="96" cy="112" r="8" fill="#ff5f57"/>
  <circle cx="124" cy="112" r="8" fill="#febc2e"/>
  <circle cx="152" cy="112" r="8" fill="#28c840"/>
  <text x="184" y="118" fill="#71717a" font-family="Noto Sans, monospace" font-size="22">aikopilka.pp.ua</text>
  <text x="1116" y="118" text-anchor="end" fill="#52525b" font-family="Noto Sans, monospace" font-size="24" font-weight="700">${escapeXml(indexLabel)}</text>

  <rect x="84" y="154" width="${Math.max(190, badge.length * 14 + 44)}" height="40" rx="20" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.45"/>
  <text x="106" y="180" fill="${accent}" font-family="Noto Sans, sans-serif" font-size="20" font-weight="700">${escapeXml(badge.toUpperCase())}</text>

  ${titleSvg}

  <line x1="84" y1="504" x2="1116" y2="504" stroke="#27272a" stroke-width="1.5"/>
  <text x="84" y="546" fill="#10b981" font-family="Noto Sans, monospace" font-size="22" font-weight="700">AI Копилка · 0 ₽ · без регистрации</text>
  <text x="1116" y="546" text-anchor="end" fill="#a1a1aa" font-family="Noto Sans, monospace" font-size="21">${escapeXml(metaLine)}</text>
</svg>`
}

function buildRssXml(materials) {
  const sorted = [...materials].sort((a, b) =>
    b.dateAdded.localeCompare(a.dateAdded)
  )
  const items = sorted
    .map((m) => {
      const link = `${SITE_URL}/material/${encodeURIComponent(m.slug)}`
      const pubDate = new Date(`${m.dateAdded}T09:00:00Z`).toUTCString()
      const cat = CATEGORY_MAP[m.category]?.label ?? m.category
      return `    <item>
      <title>${escapeXml(m.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(cat)}</category>
      <description>${escapeXml(m.description)}</description>
    </item>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AI Копилка — каталог материалов по ИИ</title>
    <link>${SITE_URL}</link>
    <description>Бесплатные практические материалы об ИИ-агентах, кодинге, API и локальных моделях.</description>
    <language>ru</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`
}

function buildLlmsTxt(materials) {
  const catLines = Object.entries(CATEGORY_MAP)
    .map(([id, meta]) => `- [${meta.label}](${SITE_URL}/category/${id})`)
    .join('\n')
  const itemLines = materials
    .map(
      (m) =>
        `- [${m.title}](${SITE_URL}/material/${m.slug}): ${m.description}`
    )
    .join('\n')

  return `# AI Копилка

> Свободный русскоязычный каталог практических материалов об ИИ (${materials.length} статей): агенты, кодинг, API, локальные модели, курсы и проверяемые скидки. Весь контент открыт полностью бесплатно по лицензии CC BY 4.0.

## Основные разделы
- [Главная страница](${SITE_URL}/)
- [О проекте](${SITE_URL}/about)
- [RSS-лента](${SITE_URL}/rss.xml)

## Категории
${catLines}

## Материалы
${itemLines}
`
}

async function main() {
  const materials = JSON.parse(fs.readFileSync(MATERIALS_PATH, 'utf8'))
  fs.mkdirSync(OG_DIR, { recursive: true })

  // 1. apple-touch-icon.png из favicon.svg
  const faviconPath = path.join(PUBLIC_DIR, 'favicon.svg')
  if (fs.existsSync(faviconPath)) {
    await sharp(faviconPath)
      .resize(180, 180)
      .png()
      .toFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'))
  }

  // 2. OG-изображения с простым кешем по sha256
  let manifest = {}
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    } catch {
      manifest = {}
    }
  }

  const nextManifest = {}
  const defaultSvg = buildOgSvg({
    badge: 'свободный каталог · 2026',
    accent: '#10b981',
    indexLabel: `${materials.length} статей`,
    title: 'Вся копилка знаний по ИИ — бесплатно и без размытия',
    metaLine: 'агенты · API · локальные LLM',
  })
  const defaultHash = crypto.createHash('sha256').update(defaultSvg).digest('hex')
  const defaultOut = path.join(PUBLIC_DIR, 'og-default.png')
  if (manifest['__default'] !== defaultHash || !fs.existsSync(defaultOut)) {
    await sharp(Buffer.from(defaultSvg)).png({ compressionLevel: 9 }).toFile(defaultOut)
  }
  nextManifest['__default'] = defaultHash

  const sorted = [...materials].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1
    return b.dateAdded.localeCompare(a.dateAdded)
  })

  let generated = 0
  for (let i = 0; i < sorted.length; i++) {
    const m = sorted[i]
    const cat = CATEGORY_MAP[m.category] ?? {
      label: m.category,
      color: '#10b981',
    }
    const svg = buildOgSvg({
      badge: cat.label,
      accent: cat.color,
      indexLabel: `#${String(i + 1).padStart(2, '0')}`,
      title: m.title,
      metaLine: `${m.readingTime} мин · ${m.type}`,
    })
    const hash = crypto.createHash('sha256').update(svg).digest('hex')
    const outFile = path.join(OG_DIR, `${m.slug}.png`)
    if (manifest[m.slug] !== hash || !fs.existsSync(outFile)) {
      await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outFile)
      generated++
    }
    nextManifest[m.slug] = hash
  }
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(nextManifest, null, 2))

  // 3. RSS и llms.txt
  fs.writeFileSync(path.join(PUBLIC_DIR, 'rss.xml'), buildRssXml(sorted))
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), buildLlmsTxt(sorted))

  console.log(
    `assets: og-default + ${sorted.length} обложек (перерисовано ${generated}), rss.xml, llms.txt, apple-touch-icon.png`
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
