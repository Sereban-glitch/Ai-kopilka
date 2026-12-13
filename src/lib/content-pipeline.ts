// Общий пайплайн контента «AI Копилка».
// Используется и CLI-скриптом (scripts/build-content.ts),
// и админ-панелью (API /api/admin/*).
//
// Файлы .md в src/content/materials/<category>/<slug>.md — единственный
// источник правды; SQLite (Prisma, модель Material) — производный индекс.

import { readdirSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs'
import { join } from 'path'
import { db } from '@/lib/db'
import { CATEGORIES } from '@/lib/categories'
import { slugifyRu } from '@/lib/slugify'

export { slugifyRu }

export const CONTENT_ROOT = join(process.cwd(), 'src/content/materials')

export const CATEGORY_IDS: readonly string[] = CATEGORIES.map((c) => c.id)

export const VALID_TYPES = [
  'гайд',
  'обзор',
  'сравнение',
  'разбор',
  'курс',
  'оффер',
  'инструмент',
] as const

export const VALID_DIFFICULTIES = ['новичок', 'средний', 'продвинутый'] as const

const MIN_WORDS: Record<string, number> = {
  гайд: 400,
  обзор: 300,
  сравнение: 450,
  разбор: 400,
  курс: 200,
  оффер: 250,
  инструмент: 300,
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export interface ParsedMaterial {
  slug: string
  title: string
  description: string
  category: string
  type: string
  difficulty: string
  readingTime: number
  featured: boolean
  dateAdded: string
  tags: string[]
  content: string
  wordCount: number
  file: string
}

/** Разбор .md с фронтматтером (см. src/content/FORMAT.md) */
export function parseFrontmatter(raw: string, file: string): ParsedMaterial {
  const lines = raw.split(/\r?\n/)
  if (lines[0]?.trim() !== '---') {
    throw new Error(`${file}: нет открывающего '---' фронтматтера`)
  }
  let end = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i]?.trim() === '---') {
      end = i
      break
    }
  }
  if (end === -1) {
    throw new Error(`${file}: нет закрывающего '---' фронтматтера`)
  }

  const fm: Record<string, string> = {}
  for (let i = 1; i < end; i++) {
    const line = lines[i] ?? ''
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let value = line.slice(idx + 1).trim()
    // срезаем парные кавычки, если значение целиком обёрнуто в них
    if (
      value.length > 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1)
    }
    if (key) fm[key] = value
  }

  const body = lines.slice(end + 1).join('\n').trim()

  const required = [
    'slug',
    'title',
    'description',
    'category',
    'type',
    'difficulty',
    'readingTime',
    'featured',
    'dateAdded',
    'tags',
  ]
  for (const key of required) {
    if (!fm[key]) {
      throw new Error(`${file}: отсутствует обязательное поле '${key}'`)
    }
  }

  const wordCount = body
    .replace(/```[\s\S]*?```/g, ' ') // код считаем отдельно
    .split(/\s+/)
    .filter(Boolean).length

  return {
    slug: fm.slug!,
    title: fm.title!,
    description: fm.description!,
    category: fm.category!,
    type: fm.type!,
    difficulty: fm.difficulty!,
    readingTime: parseInt(fm.readingTime!, 10),
    featured: fm.featured === 'true',
    dateAdded: fm.dateAdded!,
    tags: fm.tags!
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6),
    content: body,
    wordCount,
    file,
  }
}

/** Валидация по контракту FORMAT.md: errors — блокирующие, warnings — нет */
export function validateMaterial(
  m: ParsedMaterial,
  errors: string[],
  warnings: string[]
) {
  const rel = m.file.replace(CONTENT_ROOT + '/', '')

  if (!SLUG_RE.test(m.slug)) errors.push(`${rel}: некорректный slug '${m.slug}'`)
  if (!CATEGORY_IDS.includes(m.category)) {
    errors.push(`${rel}: неизвестная категория '${m.category}'`)
  }
  if (!(VALID_TYPES as readonly string[]).includes(m.type)) {
    errors.push(`${rel}: неизвестный тип '${m.type}'`)
  }
  if (!(VALID_DIFFICULTIES as readonly string[]).includes(m.difficulty)) {
    errors.push(`${rel}: неизвестный уровень '${m.difficulty}'`)
  }
  if (!Number.isInteger(m.readingTime) || m.readingTime < 1 || m.readingTime > 60) {
    errors.push(`${rel}: readingTime должен быть целым 1–60, получено ${m.readingTime}`)
  }
  if (!DATE_RE.test(m.dateAdded)) {
    errors.push(`${rel}: dateAdded должен быть YYYY-MM-DD, получено '${m.dateAdded}'`)
  }
  if (m.tags.length < 2) warnings.push(`${rel}: мало тегов (${m.tags.length})`)
  if (m.content.length < 500) {
    errors.push(`${rel}: тело слишком короткое (${m.content.length} символов)`)
  }
  const min = MIN_WORDS[m.type] ?? 300
  if (m.wordCount < min) {
    warnings.push(`${rel}: ${m.wordCount} слов, минимум для типа '${m.type}' — ${min}`)
  }
  if (!/##\s+Полезные\s+ссылки/i.test(m.content)) {
    warnings.push(`${rel}: нет раздела '## Полезные ссылки'`)
  }
  // Проверки ниже — только по прозе (без код-блоков, где '#' — легальный комментарий)
  const prose = m.content.replace(/```[\s\S]*?```/g, '')
  if (/^#\s+/m.test(prose)) {
    warnings.push(`${rel}: используется заголовок '#' первого уровня — замените на '##'`)
  }
  if (/XXX|待补充|【.*】|будет дополнено/i.test(prose)) {
    errors.push(`${rel}: найден placeholder-текст`)
  }
}

/** Чтение всех материалов из файловой системы */
export function readAllMaterials(): {
  materials: ParsedMaterial[]
  errors: string[]
  warnings: string[]
} {
  const materials: ParsedMaterial[] = []
  const errors: string[] = []
  const warnings: string[] = []

  for (const cat of CATEGORY_IDS) {
    const dir = join(CONTENT_ROOT, cat)
    let files: string[]
    try {
      files = readdirSync(dir).filter((f) => f.endsWith('.md'))
    } catch {
      errors.push(`нет каталога ${dir}`)
      continue
    }
    for (const f of files) {
      const file = join(dir, f)
      try {
        const m = parseFrontmatter(readFileSync(file, 'utf-8'), file)
        materials.push(m)
        validateMaterial(m, errors, warnings)
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e))
      }
    }
  }

  // уникальность slug
  const seen = new Map<string, string>()
  for (const m of materials) {
    const prev = seen.get(m.slug)
    if (prev) {
      errors.push(
        `дубликат slug '${m.slug}': ${prev.replace(CONTENT_ROOT + '/', '')} и ${m.file.replace(CONTENT_ROOT + '/', '')}`
      )
    }
    seen.set(m.slug, m.file)
  }

  return { materials, errors, warnings }
}

/** Пересев SQLite из файлов (полная перестройка индекса) */
export async function seedDatabase(materials: ParsedMaterial[]) {
  await db.material.deleteMany()
  await db.material.createMany({
    data: materials.map((m) => ({
      slug: m.slug,
      title: m.title,
      description: m.description,
      category: m.category,
      type: m.type,
      difficulty: m.difficulty,
      readingTime: m.readingTime,
      featured: m.featured,
      dateAdded: m.dateAdded,
      tags: JSON.stringify(m.tags),
      content: m.content,
      wordCount: m.wordCount,
    })),
  })
}

/** Полный цикл: файлы -> валидация -> пересев. Бросает ошибку при ошибках валидации */
export async function rebuildFromFiles(): Promise<{
  count: number
  warnings: string[]
}> {
  const { materials, errors, warnings } = readAllMaterials()
  if (errors.length > 0) {
    throw new Error('Ошибки валидации:\n' + errors.map((e) => '  ✗ ' + e).join('\n'))
  }
  if (materials.length === 0) {
    throw new Error('Нет материалов — нечего сеять')
  }
  await seedDatabase(materials)
  return { count: materials.length, warnings }
}

/** Сериализация материала обратно в .md-файл */
export function materialToMarkdown(m: Omit<ParsedMaterial, 'file' | 'wordCount'>): string {
  const fm = [
    '---',
    `slug: ${m.slug}`,
    `title: ${m.title.replace(/\n/g, ' ')}`,
    `description: ${m.description.replace(/\n/g, ' ')}`,
    `category: ${m.category}`,
    `type: ${m.type}`,
    `difficulty: ${m.difficulty}`,
    `readingTime: ${m.readingTime}`,
    `featured: ${m.featured ? 'true' : 'false'}`,
    `dateAdded: ${m.dateAdded}`,
    `tags: ${m.tags.join(', ')}`,
    '---',
    '',
  ].join('\n')
  return fm + m.content.trim() + '\n'
}

/** Запись материала в файл по его категории */
export function writeMaterialFile(m: Omit<ParsedMaterial, 'file' | 'wordCount'>) {
  const dir = join(CONTENT_ROOT, m.category)
  if (!existsSync(dir)) {
    throw new Error(`категория '${m.category}' не существует (нет каталога ${dir})`)
  }
  const path = join(dir, `${m.slug}.md`)
  writeFileSync(path, materialToMarkdown(m), 'utf-8')
  return path
}

/** Поиск файла материала по slug во всех категориях */
export function findMaterialFile(slug: string): string | null {
  for (const cat of CATEGORY_IDS) {
    const path = join(CONTENT_ROOT, cat, `${slug}.md`)
    if (existsSync(path)) return path
  }
  return null
}

/** Удаление файла материала по slug */
export function deleteMaterialFile(slug: string): boolean {
  const path = findMaterialFile(slug)
  if (!path) return false
  unlinkSync(path)
  return true
}
