---
slug: openclaw-linux-mint
title: OpenClaw на Linux Mint: подключаем OpenRouter и бесплатные модели
description: Ставим OpenClaw на домашний сервер с Linux Mint, подключаем модели через OpenRouter, собираем бесплатную связку на моделях с суффиксом :free и не открываем порты наружу.
category: agents
type: гайд
difficulty: средний
readingTime: 10
featured: true
dateAdded: 2026-11-24
tags: OpenClaw, Linux Mint, OpenRouter, ИИ-агенты, self-hosted
---

OpenClaw — открытый персональный ИИ-ассистент (MIT, репозиторий `openclaw/openclaw`), который живёт на вашей машине и разговаривает с вами там, где удобно: Telegram, WhatsApp, Discord, Slack и ещё два десятка каналов. Проект вырос из личной игрушки Питера Штайнбергера и сменил несколько имён — Warelay, Clawdbot, Moltbot — прежде чем стать OpenClaw под крылом независимой OpenClaw Foundation (история имён зафиксирована в официальном VISION.md). Ниже — практический гайд: установка на Linux Mint, подключение OpenRouter, бесплатные модели и правила безопасности. Всё по официальной документации на ноябрь 2026.

## Почему именно свой сервер

OpenClaw проектировался как «ассистент на вашем железе»: состояние, память и токены живут у вас, а не у вендора. Один Gateway (шлюз) обслуживает сессии, инструменты и каналы; доступ к нему — через Control UI, CLI или TUI. Платного тира нет: это не фримиум, а открытый проект. Linux Mint подходит идеально: это обычный Debian/Ubuntu-стек, который стоит на куче домашних серверов.

## Шаг 1. Ставим Node.js 24+

Установщик OpenClaw сам подтянет поддерживаемый runtime, но если управляете Node сами — нужна версия 24.16+ (или 26.1+; для безопасности рекомендованы 24.22+ / 26.12+). Через NodeSource на Mint/Ubuntu:

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version
```

## Шаг 2. Устанавливаем OpenClaw

Официальный скрипт (macOS / Linux / WSL2):

```bash
curl -fsSL https://openclaw.ai/install.sh | bash
```

Если Node уже под контролем — ставьте npm-пакет напрямую:

```bash
npm install -g openclaw@latest --allow-scripts=openclaw
```

Версии у проекта календарные: на ноябрь 2026 свежий релиз — 2026.11.10. Проверка:

```bash
openclaw --version
```

Вариант с `git clone` из README — для разработчиков проекта (pnpm-воркспейс); для пользовательской установки он не нужен.

## Шаг 3. Онбординг

```bash
openclaw onboard --install-daemon
```

Мастер проверит доступ к модели, создаст workspace и настроит Gateway. Дальше:

```bash
openclaw gateway status   # шлюз жив?
openclaw dashboard        # открывает Control UI
```

## Шаг 4. Подключаем OpenRouter

OpenRouter — единый API к сотням моделей. Два официальных пути в OpenClaw:

**OAuth (рекомендуется):**

```bash
openclaw onboard --auth-choice openrouter-oauth
```

Откроется браузерный вход (PKCE); на headless-сервере OpenClaw сам напечатает URL и попросит вставить адрес редиректа.

**API-ключом:**

```bash
# ключ берём на openrouter.ai/keys
openclaw onboard --auth-choice openrouter-api-key
```

Ключ сохраняется в credential store, а ссылка на него — в конфиге `~/.openclaw/openclaw.json` (формат JSON5):

```json5
{
  env: { vars: { OPENROUTER_API_KEY: "sk-or-..." } },
  agents: {
    defaults: {
      model: { primary: "openrouter/auto" },
    },
  },
}
```

Модели указываются как `openrouter/<провайдер>/<модель>`, переключение — `openclaw models set openrouter/<провайдер>/<модель>`. Быстрая проверка в чате: `/login openrouter`, затем выбор модели через `/model`.

## Шаг 5. Бесплатная связка на моделях :free

У OpenRouter есть бесплатные варианты моделей с суффиксом `:free` — они помечены в каталоге (фильтр `max_price=0`). Лимиты официальные, на ноябрь 2026:

- **без пополнения счёта** — 50 запросов в день на бесплатные модели;
- **после разового пополнения на 10 долларов** — дневной лимит поднимается до 1000 запросов в день (деньги при этом не списываются за `:free`-модели).

Схема «почти бесплатно»: разово кладёте $10, получаете 1000 запросов в день к `:free`-моделям и параллельно имеете запас на платные модели для сложных задач. Есть и `openrouter/free` — Free Models Router, который сам выбирает случайную подходящую бесплатную модель под запрос (учитывает инструменты, vision, structured outputs).

> Лимитами управляет OpenRouter, и постоянство бесплатного тира никто не обещает — даже в доках интеграций OpenClaw это оговорено отдельно. Стратегия: `:free` для рутины, платная модель по умолчанию для сложных задач.

## Шаг 6. Безопасность — читаем до подключения каналов

- **Не открывайте порты наружу.** Gateway по умолчанию слушает loopback; для доступа извне нужны осознанные действия (reverse proxy, TLS). Прежде чем это делать, прочитайте security-гайд и exposure-runbook в документации.
- **Входящие сообщения — недоверенный ввод.** Любой, кто пишет боту в канал, — это prompt injection на доверии. Для DM-каналов включено спаривание: неизвестный отправитель подтверждается вручную через `openclaw pairing approve <channel> <code>`.
- **Токены — в credential store и переменных окружения**, не в комментариях конфига. Ключ OpenRouter хранится как `OPENROUTER_API_KEY`; конфиг-файл `~/.openclaw/openclaw.json` должен быть закрыт от чтения чужими пользователями.
- **Sandbox для инструментов.** По умолчанию инструменты главного сеанса работают на хосте; перед тем как давать ассистенту что-то серьёзное, настройте sandboxing по официальному гайду.

## Что запомнить

- Установка: `curl -fsSL https://openclaw.ai/install.sh | bash` или `npm install -g openclaw@latest` (Node 24.16+), онбординг — `openclaw onboard --install-daemon`.
- OpenRouter: `/login openrouter` или `--auth-choice openrouter-api-key`; модель — `openrouter/<провайдер>/<модель>`.
- Бесплатно: модели `:free` дают 50 запросов в день, разовые $10 поднимают лимит до 1000 в день; роутер `openrouter/free` выбирает бесплатную модель сам.
- Безопасность: loopback по умолчанию, ручное спаривание отправителей, токены вне конфигов, sandboxing перед серьёзными задачами.

## Полезные ссылки

- [Официальный сайт OpenClaw](https://openclaw.ai)
- [Репозиторий openclaw/openclaw на GitHub](https://github.com/openclaw/openclaw)
- [Документация OpenClaw](https://docs.openclaw.ai)
- [OpenRouter в OpenClaw](https://docs.openclaw.ai/providers/openrouter)
- [Безопасность Gateway](https://docs.openclaw.ai/gateway/security)
- [OpenRouter: бесплатная модель — FAQ](https://openrouter.ai/docs/faq)
