/**
 * Общие якоря заголовков для оглавления (TOC) и рендера markdown.
 * Один алгоритм для обоих мест — id совпадают на 100%.
 */

export interface TocItem {
  id: string
  text: string
  level: 2 | 3
  /** Номер строки в исходном markdown (1-based) */
  line: number
}

/** Убирает инлайн-разметку из текста заголовка */
export function stripInline(raw: string): string {
  return raw
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]+/g, '')
    .replace(/<[^>]+>/g, '')
    .trim()
}

/** GitHub-подобный slug заголовка: кириллица сохраняется */
export function slugifyHeading(raw: string): string {
  const text = stripInline(raw)
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

/**
 * Собирает якоря всех заголовков ## и ### материала.
 * Все id уникальны и непусты:
 *  - первый заголовок с данным текстом сохраняет натуральный слаг;
 *  - повторы и коллизии («Тест», «Тест», «Тест-1») получают суффикс -1, -2…;
 *  - заголовок без букв/цифр (эмодзи, знаки) получает якорь раздел-N;
 *  - заголовки внутри код-блоков игнорируются.
 */
export function buildHeadingAnchors(markdown: string): TocItem[] {
  const lines = markdown.split('\n')
  const raw: { line: number; level: 2 | 3; text: string }[] = []
  let inFence = false

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (/^\s*(```|~~~)/.test(l)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const m = /^(#{2,3})\s+(.*)$/.exec(l)
    if (m && m[2].trim()) {
      raw.push({
        line: i + 1,
        level: m[1].length === 2 ? 2 : 3,
        text: m[2],
      })
    }
  }

  // Дедупликация по фактически занятым id, а не по тексту заголовка:
  // ловит и коллизию «Тест»/«Тест»/«Тест-1», когда суффикс дубликата
  // совпадает с натуральным слагом следующего заголовка.
  const used = new Set<string>()
  let fallbackNo = 0
  return raw.map((it) => {
    let base = slugifyHeading(it.text)
    if (!base) {
      // заголовок целиком из эмодзи/знаков — натуральный слаг пуст
      fallbackNo += 1
      base = `раздел-${fallbackNo}`
    }
    let id = base
    if (used.has(id)) {
      let n = 1
      while (used.has(`${base}-${n}`)) n += 1
      id = `${base}-${n}`
    }
    used.add(id)
    return {
      id,
      text: stripInline(it.text),
      level: it.level,
      line: it.line,
    }
  })
}
