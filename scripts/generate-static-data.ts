// Генерация src/data/materials-full.generated.json из SQLite
// для статической сборки (BUILD_MODE=static): каталог и поиск
// работают без сервера, из одного JSON-файла.
import { db } from "../src/lib/db";
import { parseTags } from "../src/lib/material-types";
import { writeFileSync, mkdirSync } from "node:fs";

async function main() {
  const rows = await db.material.findMany();
  const materials = rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    description: r.description,
    category: r.category,
    type: r.type,
    difficulty: r.difficulty,
    readingTime: r.readingTime,
    wordCount: r.wordCount,
    featured: r.featured,
    dateAdded: r.dateAdded,
    tags: parseTags(r.tags),
    content: r.content,
  }));
  mkdirSync("src/data", { recursive: true });
  writeFileSync(
    "src/data/materials-full.generated.json",
    JSON.stringify(materials)
  );

  // Лёгкие производные файлы для layout.tsx (метаданные) и sitemap.ts:
  // счётчик материалов/слов и список слагов с датами. Обновляются при
  // каждом запуске, чтобы числа на сайте не устаревали.
  const totalWords = materials.reduce((a, m) => a + (m.wordCount ?? 0), 0);
  writeFileSync(
    "src/data/site-stats.ts",
    `// Автогенерация scripts/generate-static-data.ts — не редактируйте вручную.\n` +
      `// Пересоздаётся при каждой статической сборке.\n` +
      `export const SITE_STATS = { materials: ${materials.length}, words: ${totalWords} } as const\n`
  );
  const slugs = materials.map((m) => ({ slug: m.slug, dateAdded: m.dateAdded }));
  writeFileSync(
    "src/data/material-slugs.generated.ts",
    `// Автогенерация scripts/generate-static-data.ts — не редактируйте вручную.\n` +
      `export interface MaterialSlugEntry {\n  slug: string\n  dateAdded: string\n}\n` +
      `export const MATERIAL_SLUGS: MaterialSlugEntry[] = ${JSON.stringify(slugs)}\n`
  );

  console.log(
    `materials-full.generated.json: ${materials.length} материалов, ` +
      `${Math.round(JSON.stringify(materials).length / 1024)} КБ`
  );
  console.log(
    `site-stats.ts: ${materials.length} материалов, ${totalWords} слов; ` +
      `material-slugs.generated.ts: ${slugs.length} слагов`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
