---
slug: gemini-cli-guide
title: Gemini CLI: агент от Google с щедрым бесплатным тарифом
description: Gemini CLI от Google: установка, лимиты, GEMINI.md и кастомные команды. Важно: с 18 июня 2026 бесплатный тариф переехал в Antigravity CLI — рассказываем, что изменилось и что использовать сейчас.
category: agents
type: гайд
difficulty: новичок
readingTime: 8
featured: false
dateAdded: 2026-11-15
tags: Gemini CLI, Google, ИИ-агенты, терминал, Antigravity
---

Gemini CLI — открытый терминальный агент Google (репозиторий `google-gemini/gemini-cli`, лицензия Apache 2.0), который прославился в 2025 году щедрым бесплатным лимитом для личных Google-аккаунтов. Если вы читаете этот гайд в конце 2026 — начните с важного: **18 июня 2026 Google перевёл бесплатный доступ и подписки Google AI Pro/Ultra в новый Antigravity CLI**, а сам Gemini CLI теперь развивается для корпоративных лицензий Gemini Code Assist. Разберём, что почём и как этим пользоваться.

## Куда делся бесплатный тариф

По официальному уведомлению в README репозитория:

- **Gemini CLI** (пакет `@google/gemini-cli`) — теперь инструмент для организаций с лицензиями Gemini Code Assist Standard/Enterprise и Code Assist for GitHub, плюс легаси-оплатой через API-ключи и Vertex AI.
- **Antigravity CLI** (команда `agy`) — новый интерактивный мультиагентный терминал Google, куда переехали бесплатный доступ, Google AI Pro/Ultra и поддержка свежих моделей (Gemini 4 Argon и новее).

Историческая справка для понимания масштаба: на запуске (лето 2025) Gemini CLI давал личным аккаунтам порядка 60 запросов в минуту и 1000 запросов в день бесплатно — это и сделало его народным агентом. Если вам нужен именно бесплатный агент Google сегодня — ставьте Antigravity CLI с официального сайта antigravity.google; там же есть гайд по миграции с Gemini CLI.

## Установка Gemini CLI

Если у вас корпоративная лицензия Code Assist или вы используете API-ключи:

```bash
npm install -g @google/gemini-cli
```

Альтернативы: `npx @google/gemini-cli` (разовый запуск без установки) и `brew install gemini-cli`. Актуальная версия на ноябрь 2026 — 0.71.1. Запуск — командой `gemini` в папке проекта, вход — Google-аккаунтом или ключом.

## Лимиты по типам входа

По официальной странице квот (geminicli.com/docs, значения на ноябрь 2026 — проверяйте перед стартом):

| Тип аутентификации | Лимит |
| --- | --- |
| Google-аккаунт, Code Assist для частных лиц | 1000 запросов в день |
| Google AI Pro | 1500 запросов в день |
| Google AI Ultra / Code Assist Enterprise | 2000 запросов в день |
| Gemini API Key, бесплатный уровень | 250 запросов в день (только Flash-модели) |
| Vertex AI Express Mode | без биллинга 90 дней, лимиты зависят от аккаунта |

Плюс действует ограничение запросов в минуту; при высокой нагрузке сервис может временно урезать квоту.

## GEMINI.md: память проекта

Аналог `CLAUDE.md` у Claude Code. Создайте `GEMINI.md` в корне проекта — и агент будет читать его при каждом старте: команда сборки, структура папок, соглашения по коду, что не трогать. Файлы в домашней папке (`~/.gemini/GEMINI.md`) задают глобальные правила, вложенные `GEMINI.md` — правила для подпапок. Заполнить первый файл помогает команда `/init`.

## Кастомные команды

Свои slash-команды кладутся в `.gemini/commands/` в виде TOML-файлов. Пример `.gemini/commands/refactor.toml`:

```toml
description = "Рефакторинг выбранного файла по правилам проекта"
prompt = """
Открой файл $ARGUMENTS и проведи рефакторинг по правилам из GEMINI.md:
разбивай функции длиннее 50 строк, добавляй type hints, не меняй публичный API.
"""
```

Вызов: `/refactor src/api/handlers.py` — аргументы подставляются в `$ARGUMENTS`. Личные команды живут в `~/.gemini/commands/`.

## Контроль квоты: /stats

Команда `/stats` показывает снимок использования токенов текущей сессии и связанные лимиты квоты — главный инструмент, чтобы не упереться в потолок внезапно. Сводка использования также печатается при выходе из сессии. Остальные базовые команды: `/model` (выбор модели), `/memory` (контекстные файлы), `/mcp` (MCP-серверы), `/compress` (сжатие контекста), `/plan` (режим планирования), `/resume` (возврат к сессии).

## Что запомнить

- С 18 июня 2026 бесплатный доступ и подписки Google AI переехали в Antigravity CLI (`agy`); Gemini CLI — для корпоративных лицензий Code Assist и API-ключей.
- Установка: `npm install -g @google/gemini-cli`, запуск `gemini`, вход Google-аккаунтом или ключом.
- Лимиты: 1000 запросов в день на Code Assist для частных лиц, 250 в день на бесплатном API-ключе (Flash), выше — на платных планах.
- `GEMINI.md` — память проекта, кастомные команды — TOML в `.gemini/commands/`, квота — через `/stats`.

## Полезные ссылки

- [Репозиторий google-gemini/gemini-cli на GitHub](https://github.com/google-gemini/gemini-cli)
- [Документация Gemini CLI](https://geminicli.com/docs/)
- [Квоты и тарифы](https://geminicli.com/docs/resources/quota-and-pricing)
- [Antigravity CLI — новый бесплатный агент Google](https://antigravity.google/product/antigravity-cli)
- [Гайд по миграции с Gemini CLI на Antigravity CLI](https://antigravity.google/docs/cli/gcli-migration)
