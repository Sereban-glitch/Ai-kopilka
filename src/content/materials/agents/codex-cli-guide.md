---
slug: codex-cli-guide
title: Codex CLI с нуля: установка, режимы, sandbox
description: Открытый CLI-агент OpenAI на Rust: ставим, входим через ChatGPT, разбираем approval policy, режимы sandbox и конфиг config.toml. Сравнение с Claude Code и советы по экономии токенов.
category: agents
type: гайд
difficulty: новичок
readingTime: 10
featured: false
dateAdded: 2026-11-08
tags: Codex CLI, OpenAI, ИИ-агенты, терминал, sandbox
---

Codex CLI — открытый агент OpenAI (лицензия Apache 2.0, репозиторий `openai/codex`), написанный на Rust и работающий локально в терминале. Он читает ваш код, предлагает правки и запускает команды, а изоляция построена на системных механизмах sandbox. Разберём установку, вход, режимы одобрения и конфигурацию — по официальному репозиторию на ноябрь 2026.

## Установка

Универсальный способ на Mac и Linux:

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

Через пакетные менеджеры:

```bash
npm install -g @openai/codex   # npm
brew install --cask codex      # Homebrew (macOS)
```

Актуальная версия на ноябрь 2026 — 0.172.0 (по данным реестра npm, релизы идут почти еженедельно). Проверка:

```bash
codex --version
```

## Вход через ChatGPT или API-ключ

Запустите `codex` в папке проекта и выберите **Sign in with ChatGPT**. Вход по аккаунту ChatGPT — рекомендуемый путь: использование Codex входит в подписки Plus, Pro, Business, Edu и Enterprise (точные условия включённого объёма проверяйте в справке OpenAI). Альтернатива — вход по API-ключу, он тарифицируется отдельно и требует дополнительной настройки.

## Режимы одобрения: approval policy

Codex отделяет вопрос «когда спрашивать пользователя» (approval policy) от вопроса «что вообще может выполнить агент» (sandbox). Политика задаётся флагом `--ask-for-approval` (`-a`) или в конфиге. Допустимые значения:

- `untrusted` — спрашивать обо всём, что не разрешено явным правилом (для помеченных как недоверенные проектов);
- `on-request` — модель сама решает, когда запросить одобрение (значение по умолчанию);
- `never` — никогда не спрашивать: отказы сразу возвращаются модели;
- `granular(...)` — тонкая настройка отдельных категорий запросов (эскалация sandbox, правила, MCP-элицитации).

## Sandbox-изоляция

Режим sandbox задаётся флагом `--sandbox` или полем `sandbox_mode` в конфиге:

- `read-only` — агент только читает (по умолчанию);
- `workspace-write` — запись разрешена в рабочую папку проекта;
- `danger-full-access` — полный доступ, включая сеть.

Изоляция реализована на уровне ОС: macOS использует **Seatbelt**, Linux — **Landlock**. Это не «джентльменское соглашение» в промпте, а реальные ограничения системных вызовов. Есть и крайний режим `--dangerously-bypass-approvals-and-sandbox` — только для одноразовых контейнеров, в рабочей машине ему делать нечего.

## Конфиг config.toml

Основной конфиг — `~/.codex/config.toml` (каталог переопределяется переменной `CODEX_HOME`). Для доверенного репозитория можно держать проектный `.codex/config.toml`. Минимальный пример:

```toml
# имя модели проверяйте в официальных доках — линейка обновляется часто
model = "gpt-6.2-sol"
model_reasoning_effort = "high"

approval_policy = "on-request"
sandbox_mode = "workspace-write"
```

Поля `model` и `model_reasoning_effort` управляют моделью и глубиной рассуждений, `approval_policy` и `sandbox_mode` — политиками из разделов выше. Актуальное имя модели по умолчанию и её доступность по вашему плану проверяйте в официальной документации (developers.openai.com/codex) — линейка моделей у OpenAI обновляется часто. Постоянные инструкции проекту (стиль, команды сборки, чего не делать) пишутся в файл `AGENTS.md` в корне репозитория.

## Поверхности Codex: не только терминал

| Поверхность | Как запустить | Зачем |
| --- | --- | --- |
| CLI (TUI) | `codex` | Интерактивная работа в терминале |
| Headless | `codex exec "промпт"` | Скрипты и CI: один прогон, вывод в stdout |
| Десктоп | `codex app` | Планирование и ревью вне терминала |
| IDE-расширение | VS Code, Cursor, Windsurf | Агент рядом с редактором |
| Codex Web | chatgpt.com/codex | Облачные задачи без локальной машины |

Для headless-режима полезны флаги `--json` (события в JSONL для парсинга) и `--output-last-message file.txt` (последнее сообщение агента в файл). Пример для CI:

```bash
codex exec --sandbox read-only "Прогони тесты и объясни падения" \
  --output-last-message report.md
```

Флаг `--skip-git-repo-check` позволяет работать вне git-репозитория, а `--ephemeral` — не сохранять файлы сессии на диск.

## Чем Codex CLI отличается от Claude Code

- **Ядро и лицензия:** Codex CLI — Rust и Apache 2.0; Claude Code — проприетарный npm-пакет от Anthropic.
- **Вход:** Codex — подписка ChatGPT или API-ключ OpenAI; Claude Code — подписка Claude или ключи Anthropic/облаков.
- **Модель одобрений:** у Codex политика (`approval_policy`) и песочница (`sandbox_mode`) настраиваются раздельно и независимо; у Claude Code — единые режимы (default, plan, auto, acceptEdits и другие).
- **Инструкции проекта:** `AGENTS.md` у Codex против `CLAUDE.md` у Claude Code. Конкуренция подтянула совместимость: `/init` в Claude Code умеет импортировать конфигурацию Codex.
- **Экосистема:** у Codex есть облачный Codex Web (chatgpt.com/codex), десктоп-приложение (`codex app`) и режим `codex exec` для headless-запусков в CI.

## Экономия токенов

1. **Режим `read-only` для разведки.** Задачи «объясни, как устроен модуль» не требуют записи — держите read-only по умолчанию и поднимайте до `workspace-write` только для правок.
2. **Узкие промпты.** «Исправь падающий тест в tests/test_auth.py» вместо «разберись с тестами». Меньше обходов репозитория — меньше токенов.
3. **`AGENTS.md` с командами.** Пропишите команды сборки и тестов явно, чтобы агент не тратил запросы на их поиск.
4. **`model_reasoning_effort` по задаче.** Для рутины достаточно низкого усилия, максимум — только для сложной архитектуры.
5. **Headless-запуски `codex exec` с готовым промптом.** Один прогон вместо интерактивной сессии дешевле и воспроизводимее.

## Что запомнить

- Установка: curl-скрипт, npm или brew; вход по подписке ChatGPT.
- Approval policy (`untrusted` / `on-request` / `never` / `granular`) и sandbox (`read-only` / `workspace-write` / `danger-full-access`) — независимые оси настройки.
- Изоляция на уровне ОС: Seatbelt на macOS, Landlock на Linux.
- Конфиг — `~/.codex/config.toml`, инструкции — `AGENTS.md`.
- Экономия: read-only для анализа, узкие промпты, явные команды в AGENTS.md, адекватный reasoning effort.

## Полезные ссылки

- [Репозиторий openai/codex на GitHub](https://github.com/openai/codex)
- [Документация Codex от OpenAI](https://developers.openai.com/codex)
- [Codex в подписках ChatGPT — справка OpenAI](https://help.openai.com/en/articles/11369540-codex-in-chatgpt)
- [Codex Web — облачная версия](https://chatgpt.com/codex)
