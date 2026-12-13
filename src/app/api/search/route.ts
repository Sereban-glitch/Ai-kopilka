import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Кэш всех материалов в памяти процесса: поиск по полному тексту
// 88 материалов — фильтровать в JS быстрее и проще, чем SQL LIKE по всем полям
type Row = {
  slug: string
  title: string
  description: string
  category: string
  type: string
  difficulty: string
  readingTime: number
  tags: string
  content: string
}

let cache: { rows: Row[]; at: number } | null = null

async function loadAll(): Promise<Row[]> {
  if (cache && Date.now() - cache.at < 60_000) return cache.rows
  const rows = await db.material.findMany({
    select: {
      slug: true,
      title: true,
      description: true,
      category: true,
      type: true,
      difficulty: true,
      readingTime: true,
      tags: true,
      content: true,
    },
  })
  cache = { rows, at: Date.now() }
  return rows
}

/** Чистая проза из markdown: без код-блоков и разметки — для сниппетов */
function toPlainProse(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`|_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase()
  if (q.length < 2) {
    return NextResponse.json({ items: [], total: 0 })
  }

  const terms = q.split(/\s+/).filter((t) => t.length >= 2).slice(0, 5)
  if (terms.length === 0) {
    return NextResponse.json({ items: [], total: 0 })
  }

  const rows = await loadAll()

  const scored: {
    slug: string
    title: string
    description: string
    category: string
    type: string
    difficulty: string
    readingTime: number
    score: number
    snippet: string
  }[] = []

  for (const row of rows) {
    const title = row.title.toLowerCase()
    const description = row.description.toLowerCase()
    const tags = (JSON.parse(row.tags) as string[])
      .map((t) => t.toLowerCase())
      .join(' ')
    const content = row.content.toLowerCase()

    let score = 0

    for (const term of terms) {
      if (title.includes(term)) score += 6
      if (tags.includes(term)) score += 4
      if (description.includes(term)) score += 3
      if (content.includes(term)) score += 1
    }

    if (score === 0) continue

    // Сниппет вокруг первого вхождения любого из терминов
    const prose = toPlainProse(row.content)
    const proseLower = prose.toLowerCase()
    let pos = -1
    for (const term of terms) {
      const p = proseLower.indexOf(term)
      if (p !== -1 && (pos === -1 || p < pos)) pos = p
    }

    let snippet: string
    if (pos !== -1) {
      const start = Math.max(0, pos - 90)
      const end = Math.min(prose.length, pos + 160)
      snippet =
        (start > 0 ? '…' : '') +
        prose.slice(start, end).trim() +
        (end < prose.length ? '…' : '')
    } else {
      snippet = row.description
    }

    scored.push({
      slug: row.slug,
      title: row.title,
      description: row.description,
      category: row.category,
      type: row.type,
      difficulty: row.difficulty,
      readingTime: row.readingTime,
      score,
      snippet,
    })
  }

  scored.sort((a, b) => b.score - a.score)

  return NextResponse.json({
    items: scored.slice(0, 24).map((s) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      category: s.category,
      type: s.type,
      difficulty: s.difficulty,
      readingTime: s.readingTime,
      snippet: s.snippet,
      terms,
    })),
    total: scored.length,
  })
}
