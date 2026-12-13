// Локальный «статический двойник» API для сборки без сервера
// (BUILD_MODE=static + NEXT_PUBLIC_STATIC_CATALOG=1).
// Логика поиска — построчный перенос /api/search, чтобы поведение
// совпадало один-в-один с динамической версией сайта.
import type { MaterialFull, SearchResultItem } from './material-types'

export const STATIC_MODE = process.env.NEXT_PUBLIC_STATIC_CATALOG === '1'

let cache: MaterialFull[] | null = null

async function loadAll(): Promise<MaterialFull[]> {
  if (cache) return cache
  const mod = (await import(
    // @ts-expect-error JSON-импорт генерируется скриптом generate-static-data
    '@/data/materials-full.generated.json'
  )) as unknown as { default: MaterialFull[] }
  cache = mod.default ?? (mod as unknown as MaterialFull[])
  return cache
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

export async function staticMaterial(
  slug: string
): Promise<MaterialFull | null> {
  const all = await loadAll()
  return all.find((m) => m.slug === slug) ?? null
}

export async function staticSearch(
  q: string
): Promise<{ items: SearchResultItem[]; total: number }> {
  const query = q.trim().toLowerCase()
  if (query.length < 2) return { items: [], total: 0 }

  const terms = query.split(/\s+/).filter((t) => t.length >= 2).slice(0, 5)
  if (terms.length === 0) return { items: [], total: 0 }

  const rows = await loadAll()

  const scored: (SearchResultItem & { score: number })[] = []

  for (const row of rows) {
    const title = row.title.toLowerCase()
    const description = row.description.toLowerCase()
    const tags = row.tags.map((t) => t.toLowerCase()).join(' ')
    const content = row.content.toLowerCase()

    let score = 0
    for (const term of terms) {
      if (title.includes(term)) score += 6
      if (tags.includes(term)) score += 4
      if (description.includes(term)) score += 3
      if (content.includes(term)) score += 1
    }
    if (score === 0) continue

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
      snippet,
      terms,
      score,
    })
  }

  scored.sort((a, b) => b.score - a.score)

  return {
    items: scored.slice(0, 24).map(({ score: _score, ...rest }) => rest),
    total: scored.length,
  }
}
