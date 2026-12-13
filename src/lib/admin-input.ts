// Валидация входных данных админ-панели: JSON -> ParsedMaterial

import {
  type ParsedMaterial,
  validateMaterial,
} from '@/lib/content-pipeline'

export interface MaterialInput {
  slug?: unknown
  title?: unknown
  description?: unknown
  category?: unknown
  type?: unknown
  difficulty?: unknown
  readingTime?: unknown
  featured?: unknown
  dateAdded?: unknown
  tags?: unknown
  content?: unknown
}

function str(v: unknown): string {
  if (typeof v === 'string') return v.trim()
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  return ''
}

/** Собирает ParsedMaterial из JSON-тела запроса админки */
export function toParsedMaterial(input: MaterialInput): ParsedMaterial {
  const tags: string[] = Array.isArray(input.tags)
    ? input.tags.map((t) => String(t).trim()).filter(Boolean)
    : str(input.tags)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

  const content = str(input.content)
  const wordCount = content
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length

  return {
    slug: str(input.slug),
    title: str(input.title),
    description: str(input.description),
    category: str(input.category),
    type: str(input.type),
    difficulty: str(input.difficulty),
    readingTime: parseInt(str(input.readingTime) || '0', 10),
    featured: input.featured === true || input.featured === 'true',
    dateAdded: str(input.dateAdded),
    tags: tags.slice(0, 6),
    content,
    wordCount,
    file: '(админка)',
  }
}

/** Валидация; возвращает список блокирующих ошибок (пустой = ок) */
export function validateInput(m: ParsedMaterial): string[] {
  const errors: string[] = []
  const warnings: string[] = []
  validateMaterial(m, errors, warnings)
  return errors
}
