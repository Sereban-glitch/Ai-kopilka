---
slug: qwen-code-mcp-skills-setup
title: MCP и Skills в Qwen Code: полная настройка
description: Как установить открытый CLI-агент Qwen Code, подключить MCP-серверы, настроить систему Skills и кастомные команды — с реальными командами и примерами конфигов.
category: skills
type: гайд
difficulty: средний
readingTime: 9
featured: false
dateAdded: 2026-10-06
tags: Qwen Code, MCP, Skills, CLI-агент, настройка
---

**Qwen Code** — открытый CLI-агент для кодинга от команды Alibaba (проект вырос из Gemini CLI). Из коробки умеет агентный цикл, работает с MCP-серверами, имеет систему Skills, сабагенты и память. Материал — пошаговая настройка: установка, аутентификация, MCP, Skills и кастомные команды. Все команды и пути сверены с официальным репозиторием github.com/QwenLM/qwen-code и документацией qwenlm.github.io/qwen-code-docs на момент публикации (ноябрь 2026).

## Установка

Требуется Node.js 22 или новее. Основные способы:

```bash
# npm — основной путь
npm install -g @qwen-code/qwen-code@latest

# Homebrew (macOS / Linux)
brew install qwen-code

# автономный скрипт установки (без npm)
curl -fsSL https://qwen-code-assets.oss-cn-hangzhou.aliyuncs.com/installation/install-qwen-standalone.sh | bash
```

После установки перезапустите терминал, чтобы обновились переменные окружения. Проверка:

```bash
qwen --version
```

Запуск в каталоге проекта:

```bash
cd /path/to/your-project
qwen
```

## Аутентификация: что выбрать

При первом запуске (или по команде `/auth`) Qwen Code показывает меню с вариантами входа. На момент публикации (ноябрь 2026) варианты такие:

- **Qwen Account with Subscription** — вход через OAuth с аккаунтом chat.qwen.ai, но требует активной подписки Plus или Pro. Если в старых гайдах вы видели «бесплатный вход через Qwen OAuth» — эта опция переросла в подписочную.
- **QwenCloud** — официальный API-платформа: Token Plan (подписка с месячной квотой кредитов) или Standard API Key (pay-as-you-go). Внутри явно выбирается платформа: китайская или международная.
- **Alibaba ModelStudio** — Coding Plan для индивидуальных разработчиков (недельная квота включена), Token Plan для команд или обычный API-ключ.
- **Third-party Providers** — готовые пресеты для API-ключей DeepSeek, Grok, MiniMax, Z.AI, Kimi, ModelScope, OpenRouter и других.
- **Custom Provider** — любой OpenAI-, Anthropic- или Gemini-совместимый эндпоинт, включая локальные серверы.

Для тестирования без затрат разумный путь — ключ от провайдера с бесплатным тирами (например, OpenRouter) через Third-party Providers.

## Настройка MCP-серверов

MCP (Model Context Protocol) подключает к агенту внешние инструменты: базы данных, файловые системы, API. Qwen Code загружает серверы из секции `mcpServers` в settings.json. Два способа настройки — CLI или правка файла.

Быстрый старт через CLI:

```bash
# удалённый HTTP-сервер
qwen mcp add --transport http my-server http://localhost:3000/mcp

# с заголовком авторизации
qwen mcp add --transport http httpServerWithAuth http://localhost:3000/mcp \
  --header "Authorization: Bearer your-api-token" --timeout 5000

# локальный процесс (stdio)
qwen mcp add pythonTools -e DATABASE_URL=$DB_CONNECTION_STRING \
  --timeout 15000 python -m my_mcp_server --port 8080
```

Те же серверы в файле `.qwen/settings.json` в корне проекта:

```json
{
  "mcpServers": {
    "pythonTools": {
      "command": "python",
      "args": ["-m", "my_mcp_server", "--port", "8080"],
      "env": {
        "DATABASE_URL": "$DB_CONNECTION_STRING"
      },
      "timeout": 15000
    },
    "httpServerWithAuth": {
      "httpUrl": "http://localhost:3000/mcp",
      "headers": {
        "Authorization": "Bearer your-api-token"
      },
      "timeout": 5000
    }
  }
}
```

Области конфигурации (scopes):

| Scope | Файл | Действие |
| --- | --- | --- |
| Пользовательский | `~/.qwen/settings.json` | Все проекты на машине |
| Проектный | `.qwen/settings.json` в корне проекта | Только проект, можно коммитить в git |

Управление серверами внутри сессии — команда `/mcp`: диалог показывает подключённые серверы, их инструменты и ресурсы.

Транспорты: `http` (рекомендуется для удалённых сервисов, поле `httpUrl`), `sse` (устаревающий вариант для старых серверов, поле `url`), `stdio` (локальный процесс, поля `command` и `args`). Если сервер поддерживает и HTTP, и SSE — выбирайте HTTP.

Бонусы MCP-интеграции: промпты, объявленные сервером, становятся слеш-командами вида `/my_prompt --arg1="value"`, а ресурсы вставляются в сообщение синтаксисом `@имясервера:uri` — например, `summarize @myserver:file:///docs/spec.md`.

## Система Skills

Skills — пакеты инструкций и опциональных скриптов, которые модель подгружает по мере необходимости. Каждый скилл — каталог с файлом `SKILL.md`.

Где живут скиллы:

```bash
# личные скиллы (доступны во всех проектах)
mkdir -p ~/.qwen/skills/my-skill-name

# проектные скиллы (шарятся с командой через git)
mkdir -p .qwen/skills/my-skill-name
```

Qwen Code также читает каталоги `~/.agents/skills/` и `.agents/skills/` — если скилл с одинаковым именем есть в обоих местах, приоритет у `~/.qwen/skills/`.

Минимальный `SKILL.md`:

```markdown
---
description: Готовит release notes из истории коммитов между двумя тегами.
---

Собери список изменений между тегами через git log, сгруппируй
по категориям: features, fixes, breaking changes.
Формат — Markdown, язык — русский.
```

Управление и автоматизация:

- `/skills` — интерактивная панель: браузинг, поиск, включение/выключение, запуск скиллов.
- `/learn` — дистиллирует документацию или код в новый скилл: `/learn https://docs.example.com/api` или `/learn ~/projects/acme-sdk`. Результат появляется в `.qwen/skills/learned-skill-<name>/SKILL.md` с меткой `source: learned`.
- Встроенные скиллы: `/review`, `/batch`, `/bugfix` работают из коробки; `/curator` поддерживает библиотеку в порядке.
- Автогенерация скиллов (opt-in): агент создаёт скиллы сам; неактивные авто-скиллы через 30 дней помечаются устаревшими, через 90 — переносятся в `.qwen/archived-skills/`, ничего не удаляется навсегда.

Скиллы вызываются моделью автоматически по description, либо явно — как слеш-команда `/<имя-скилла>`.

## Кастомные команды

Пользовательские слеш-команды — Markdown-файлы с опциональным YAML-фронтматтером:

- `~/.qwen/commands/test.md` → команда `/test` (доступна во всех проектах);
- `<проект>/.qwen/commands/git/commit.md` → команда `/git:commit` (разделитель пути превращается в двоеточие).

Формат файла:

```markdown
---
description: Code analysis tool
---

Проанализируй файл {{args}} и перечисли потенциальные баги.
```

`{{args}}` подставляет аргументы команды: `/test src/app.ts` передаст `src/app.ts` в промпт. Приоритет: проектные команды перекрывают пользовательские с одинаковым именем. Старый TOML-формат ещё поддерживается, но объявлен устаревшим — используйте Markdown.

## Что запомнить

- Установка: `npm install -g @qwen-code/qwen-code@latest`, нужен Node.js 22+.
- Вход через Qwen Account на ноябрь 2026 требует подписки Plus/Pro; для бесплатного старта берите ключ стороннего провайдера.
- MCP: `qwen mcp add --transport http <имя> <url>`, конфиги в `~/.qwen/settings.json` или `.qwen/settings.json`, управление — `/mcp`.
- Skills: каталог + `SKILL.md`, личные в `~/.qwen/skills/`, проектные в `.qwen/skills/`; `/learn` создаёт скиллы из документации.
- Кастомные команды: `.qwen/commands/*.md` с `{{args}}`, вложенные папки дают префиксы через двоеточие.

## Полезные ссылки

- [Репозиторий Qwen Code](https://github.com/QwenLM/qwen-code)
- [Документация Qwen Code](https://qwenlm.github.io/qwen-code-docs/)
- [MCP в Qwen Code](https://qwenlm.github.io/qwen-code-docs/en/users/features/mcp/)
- [Skills в Qwen Code](https://qwenlm.github.io/qwen-code-docs/en/users/features/skills/)
- [Аутентификация в Qwen Code](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/)
