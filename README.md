# AI Копилка

Каталог практических материалов об ИИ: [aikopilka.pp.ua](https://aikopilka.pp.ua/).

## Структура

- [Статьи в Markdown](src/content/materials/) и [формат контента](src/content/FORMAT.md).
- Маршруты публичных страниц: `src/app/category` и `src/app/material`; метаданные и sitemap: `src/lib/seo.ts`, `src/app/sitemap.ts`.
- [TD-01: редактор контента](docs/TECH-DEBT.md). Публичный сайт статический, старый локальный редактор не предназначен для внешнего доступа.

## Локальная статическая сборка

Потребуются Node.js 22+ и npm. Для импорта TypeScript из Markdown нужен Bun.

```sh
npm ci
cp .env.example .env
npx prisma generate
npx prisma db push
bun scripts/build-content.ts
bash scripts/build-static.sh
```

Сборка создаёт `out/` и не публикует сайт. Импорт заменяет материалы в указанной SQLite: используйте только свежую локальную базу. Старый рабочий репозиторий, личные данные, настройки деплоя, архивы агента, файлы подтверждения аккаунтов и пересылки в Telegram не входят в этот снимок.

Изменения адресов страниц, публикация на действующий сайт и настройка админки требуют отдельного решения владельца.
