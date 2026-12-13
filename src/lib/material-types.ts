// Общие типы и утилиты каталога «AI Копилка»
// Используются и на сервере (page.tsx), и на клиенте (компоненты)

export interface MaterialMeta {
  slug: string
  title: string
  description: string
  category: string
  type: string
  difficulty: string
  readingTime: number
  wordCount: number
  featured: boolean
  dateAdded: string
  tags: string[]
}

export interface MaterialFull extends MaterialMeta {
  content: string
}

export interface SearchResultItem {
  slug: string
  title: string
  description: string
  category: string
  type: string
  difficulty: string
  readingTime: number
  snippet: string
  terms: string[]
}

export function parseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as string[]) : []
  } catch {
    return []
  }
}

/** Сортировка: сначала рекомендуемые, затем новые */
export function sortMaterials(list: MaterialMeta[]): MaterialMeta[] {
  return [...list].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1
    return b.dateAdded.localeCompare(a.dateAdded)
  })
}

/** Русская плюрализация: plural(5, ['материал', 'материала', 'материалов']) */
export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const d = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (d > 1 && d < 5) return forms[1]
  if (d === 1) return forms[0]
  return forms[2]
}

/** 2026-11-21 -> «21 ноября 2026» */
export function formatDateRu(iso: string): string {
  const months = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ]
  const [y, m, d] = iso.split('-').map((x) => parseInt(x, 10))
  if (!y || !m || !d) return iso
  return `${d} ${months[m - 1]} ${y}`
}

/** 70000 -> «70 000» */
export function formatNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}
