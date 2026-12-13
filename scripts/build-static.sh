#!/usr/bin/env bash
# Статическая сборка «AI Копилки» в out/ для деплоя на статический хостинг
# (surge.sh / Cloudflare Pages).
#
# Механика: API-роуты и админ-панель несовместимы с output:export — на время
# сборки они переименовываются в src/app/_api и src/app/_admin (папки с "_"
# App Router игнорирует), после сборки возвращаются. Самовосстанавливается,
# если прошлый запуск был убит посреди сборки.
#
# Админка скрывается и из соображений безопасности: на статическом хостинге
# API всё равно нет, а страница логина в продакшене не нужна.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

echo "[1/4] Самопроверка: API-роуты и админка на месте?"
if [ ! -d src/app/api ] && [ -d src/app/_api ]; then
  echo "  восстановление после прерванного запуска..."
  mv src/app/_api src/app/api
fi
if [ ! -d src/app/admin ] && [ -d src/app/_admin ]; then
  echo "  восстановление админки после прерванного запуска..."
  mv src/app/_admin src/app/admin
fi
if [ ! -d src/app/api ]; then
  echo "ОШИБКА: src/app/api отсутствует и восстановить нечего!" >&2
  exit 1
fi

echo "[2/4] Генерация данных каталога..."
if command -v bun >/dev/null 2>&1; then
  bun scripts/generate-static-data.ts
else
  node -e '
    const { PrismaClient } = require("@prisma/client");
    const { writeFileSync, mkdirSync } = require("node:fs");
    const db = new PrismaClient();
    const parseTags = (raw) => { try { const p = JSON.parse(raw); return Array.isArray(p) ? p : []; } catch { return []; } };
    (async () => {
      const rows = await db.material.findMany();
      const materials = rows.map((r) => ({
        slug: r.slug, title: r.title, description: r.description, category: r.category,
        type: r.type, difficulty: r.difficulty, readingTime: r.readingTime, wordCount: r.wordCount,
        featured: r.featured, dateAdded: r.dateAdded, tags: parseTags(r.tags), content: r.content,
      }));
      mkdirSync("src/data", { recursive: true });
      writeFileSync("src/data/materials-full.generated.json", JSON.stringify(materials));
      const totalWords = materials.reduce((a, m) => a + (m.wordCount ?? 0), 0);
      writeFileSync(
        "src/data/site-stats.ts",
        "// Автогенерация scripts/generate-static-data.ts — не редактируйте вручную.\n" +
        "// Пересоздаётся при каждой статической сборке.\n" +
        `export const SITE_STATS = { materials: ${materials.length}, words: ${totalWords} } as const\n`
      );
      const slugs = materials.map((m) => ({ slug: m.slug, dateAdded: m.dateAdded }));
      writeFileSync(
        "src/data/material-slugs.generated.ts",
        "// Автогенерация scripts/generate-static-data.ts — не редактируйте вручную.\n" +
        "export interface MaterialSlugEntry {\n  slug: string\n  dateAdded: string\n}\n" +
        `export const MATERIAL_SLUGS: MaterialSlugEntry[] = ${JSON.stringify(slugs)}\n`
      );
      console.log(`materials-full.generated.json: ${materials.length} материалов, ${Math.round(JSON.stringify(materials).length / 1024)} КБ`);
      console.log(`site-stats.ts: ${materials.length} материалов, ${totalWords} слов; material-slugs.generated.ts: ${slugs.length} слагов`);
    })().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
  '
fi
node scripts/generate-static-assets.mjs

PAGE_FILE="src/app/page.tsx"
restore_all() {
  if [ -d src/app/_api ]; then
    mv src/app/_api src/app/api
    echo "[restore] API-роуты возвращены"
  fi
  if [ -d src/app/_admin ]; then
    mv src/app/_admin src/app/admin
    echo "[restore] админка возвращена"
  fi
  if [ -f "$PAGE_FILE.dynamic-bak" ]; then
    mv "$PAGE_FILE.dynamic-bak" "$PAGE_FILE"
    echo "[restore] page.tsx восстановлен"
  fi
}
trap restore_all EXIT

# Next 16 требует статический литерал в export const dynamic —
# подменяем всю строку на force-static только на время сборки
if [ -f "$PAGE_FILE" ] && grep -q "^export const dynamic" "$PAGE_FILE"; then
  cp "$PAGE_FILE" "$PAGE_FILE.dynamic-bak"
  sed -i "s|^export const dynamic = .*|export const dynamic = 'force-static'|" "$PAGE_FILE"
  echo "[3/4] page.tsx: временно force-static; API-роуты скрыты"
fi
mv src/app/api src/app/_api
mv src/app/admin src/app/_admin

echo "[4/4] next build (static)..."
rm -rf out .next-static
if command -v bunx >/dev/null 2>&1; then
  BUILD_MODE=static NEXT_PUBLIC_STATIC_CATALOG=1 bunx next build
else
  BUILD_MODE=static NEXT_PUBLIC_STATIC_CATALOG=1 ./node_modules/.bin/next build
fi

# При кастомном distDir Next кладёт экспорт прямо в .next-static
if [ -d .next-static ] && [ ! -d out ]; then
  mv .next-static out
fi

# контрольная проверка целостности после restore — в trap
restore_all
trap - EXIT

if [ ! -d src/app/api/material ] || [ ! -f src/app/admin/page.tsx ]; then
  echo "ОШИБКА: API-роуты или админка не восстановились!" >&2
  exit 1
fi

echo
echo "ГОТОВО: статический сайт в $(pwd)/out (API-роуты целы)"
du -sh out | head -1
