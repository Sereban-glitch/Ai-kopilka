// Сборка каталога «AI Копилка»:
//   src/content/materials (все .md)  ->  SQLite (Prisma, модель Material)
//
// Запуск: bun scripts/build-content.ts
//
// Логика парсинга/валидации/сида живёт в src/lib/content-pipeline.ts
// и переиспользуется админ-панелью (API /api/admin/*).

import {
  readAllMaterials,
  seedDatabase,
  CATEGORY_IDS,
} from '../src/lib/content-pipeline'

async function main() {
  const { materials, errors, warnings } = readAllMaterials()

  // статистика
  console.log('=== Сборка каталога «AI Копилка» ===\n')
  const byCat = new Map<string, { count: number; words: number; minutes: number }>()
  for (const m of materials) {
    const s = byCat.get(m.category) ?? { count: 0, words: 0, minutes: 0 }
    s.count++
    s.words += m.wordCount
    s.minutes += m.readingTime
    byCat.set(m.category, s)
  }
  for (const cat of CATEGORY_IDS) {
    const s = byCat.get(cat)
    console.log(
      `  ${cat.padEnd(8)} ${String(s?.count ?? 0).padStart(3)} материалов, ` +
        `${String(s?.words ?? 0).padStart(6)} слов, ~${s?.minutes ?? 0} мин чтения`
    )
  }
  const totalWords = materials.reduce((a, m) => a + m.wordCount, 0)
  const totalMinutes = materials.reduce((a, m) => a + m.readingTime, 0)
  const featured = materials.filter((m) => m.featured).length
  console.log(
    `\n  ИТОГО:    ${materials.length} материалов, ${totalWords} слов, ` +
      `~${Math.round(totalMinutes / 60)} ч чтения, featured: ${featured}`
  )

  if (warnings.length) {
    console.log(`\n--- Предупреждения (${warnings.length}) ---`)
    for (const w of warnings) console.log('  ⚠ ' + w)
  }
  if (errors.length) {
    console.log(`\n--- Ошибки (${errors.length}) ---`)
    for (const e of errors) console.log('  ✗ ' + e)
    console.log('\nСборка отменена: исправьте ошибки.')
    process.exit(1)
  }

  if (materials.length === 0) {
    console.log('\nНет материалов — нечего сеять.')
    process.exit(1)
  }

  // сид
  await seedDatabase(materials)
  console.log(`\nБаза пересеяна: ${materials.length} материалов.`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
