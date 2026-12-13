---
slug: qwen-code-agent-guide
title: Qwen Code как агент: установка и настройка
description: Открытый CLI-агент Alibaba на базе Gemini CLI: установка, вход через Qwen Account, субагенты и MCP, кастомные команды. Когда Qwen Code выгоднее Claude Code или Codex.
category: agents
type: гайд
difficulty: новичок
readingTime: 9
featured: false
dateAdded: 2026-10-27
tags: Qwen Code, ИИ-агенты, терминал, Alibaba, открытый код
---

Qwen Code — открытый агентный CLI от команды Alibaba, который вырос из кодовой базы Google Gemini CLI (это признано и в самом README: проект «изначально основан на Gemini CLI v0.8.2», а с версии 0.1 развивается независимо). Это мультипротокольный фреймворк: OpenAI-, Anthropic-, Gemini- и Qwen-совместимые API, локальные модели через Ollama и vLLM. Разберём установку, вход и ключевые возможности по официальным источникам на ноябрь 2026.

## Установка

Автономный скрипт (Linux/macOS):

```bash
curl -fsSL https://qwen-code-assets.oss-cn-hangzhou.aliyuncs.com/installation/install-qwen-standalone.sh | bash
```

Через npm (требуется Node.js 22+):

```bash
npm install -g @qwen-code/qwen-code@latest
```

Через Homebrew: `brew install qwen-code`. Актуальная версия на ноябрь 2026 — 0.28.6, параллельно существует ветка Qwen Code 1.0 Preview с объединёнными наработками редактора Qoder. Запуск — в папке проекта:

```bash
cd ~/projects/my-app
qwen
```

## Вход: пять опций /auth

Внутри сессии выполните `/auth`. На момент публикации (ноябрь 2026) меню предлагает:

1. **Qwen Account with Subscription** — вход через Qwen OAuth с подпиской Plus или Pro с chat.qwen.ai.
2. **QwenCloud** — Token Plan (подписка с месячной квотой кредитов) или Standard API Key (pay-as-you-go), выбор между китайской платформой и международной QwenCloud.
3. **Alibaba ModelStudio** — включая Coding Plan для индивидуальных разработчиков с включённой недельной квотой.
4. **Сторонние провайдеры** — API-ключи DeepSeek, Grok и других.
5. **API Key (гибко)** — ручная настройка любых OpenAI-совместимых эндпоинтов через `~/.qwen/settings.json`.

> Раньше вход через Qwen Account давал щедрый бесплатный лимит запросов без подписки. На ноябрь 2026 первый пункт меню — подписочный, а бесплатные условия не гарантированы: проверяйте актуальные тарифы на chat.qwen.ai и в QwenCloud.

## Ключевые возможности

- **Агентное ядро из коробки:** Auto-Memory (накопление памяти между сессиями), Skills (переиспользуемые сценарии), SubAgents, поддержка MCP с первой сессии.
- **`/mcp`** — список подключённых MCP-серверов и их инструментов; серверы настраиваются в `settings.json`.
- **Кастомные команды** — свои slash-команды в TOML-файлах проекта (наследие Gemini CLI), например `.qwen/commands/deploy.toml`.
- **`/model`** — переключение модели на лету; `--model` при старте для headless-режима.
- **`/stats`** — интерактивная статистика использования: сессии, активность, эффективность.
- **`/memory`** и `/remember` — менеджер памяти и быстрая запись фактов.
- **Каналы:** `qwen channel start` подключает Telegram, DingTalk, WeChat, Feishu, Email и GitHub — агент отвечает там, где вы пишете.
- **Headless:** `qwen -p "промпт"` для скриптов и CI.

## Когда выбирать Qwen Code

- **Открытость насквозь.** И фреймворк, и модели Qwen (включая линейки Qwen3-Coder) — открытые веса. Можно унести всё: код агента, веса, конфиги.
- **Ноль привязки к провайдеру.** Поддержка четырёх протоколов и локальных моделей через Ollama/vLLM — Claude Code жёстко привязан к Anthropic, Codex CLI — к OpenAI.
- **Цена.** Квоты Coding Plan в ModelStudio и регулярные промо делают его одним из самых дешёвых входов в агентный кодинг. Бесплатные лимиты на ноябрь 2026 не гарантированы — сверяйтесь с официальными тарифами.
- **Мультиплатформенность.** Терминал, десктоп-приложение, Web UI (`qwen serve --open`), плагины для VS Code, Zed и JetBrains, SDK для TypeScript/Python/Java.

Кодек сложный и вы глубоко в экосистеме Anthropic — Claude Code остаётся более зрелым выбором. Но для персональных проектов, экспериментов с локальными моделями и бюджетной работы Qwen Code — реальная альтернатива без вендор-лока.

## Что запомнить

- Установка: npm (`@qwen-code/qwen-code`, Node 22+), brew или автономный скрипт; запуск `qwen` в папке проекта.
- `/auth` — пять способов входа: подписка Qwen, QwenCloud, ModelStudio, сторонние провайдеры, свой API-ключ.
- Наследие Gemini CLI: кастомные команды TOML, `GEMINI.md`-подобные файлы контекста, `/stats`, `/mcp`.
- Сильные стороны: открытость, мультипротокольность, каналы (Telegram и другие), субагенты.
- Бесплатные лимиты меняются — проверяйте на chat.qwen.ai и в документации перед стартом.

## Полезные ссылки

- [Репозиторий QwenLM/qwen-code на GitHub](https://github.com/QwenLM/qwen-code)
- [Документация Qwen Code](https://qwenlm.github.io/qwen-code-docs/en/users/overview)
- [Аутентификация: варианты входа](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/)
- [Справочник slash-команд](https://qwenlm.github.io/qwen-code-docs/en/users/features/commands/)
- [Qwen Chat — подписки и доступ](https://chat.qwen.ai)
