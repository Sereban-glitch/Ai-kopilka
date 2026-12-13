---
slug: openhands-guide
title: OpenHands: автономный агент-разработчик в Docker
description: OpenHands (бывший OpenDevin) — самоорганизующийся агент в песочнице: запуск через Docker или npm, любая модель через LiteLLM, сценарий issue → fix → pull request и готовые автоматизации в Agent Canvas.
category: agents
type: гайд
difficulty: средний
readingTime: 9
featured: false
dateAdded: 2026-09-14
tags: OpenHands, Docker, ИИ-агенты, автоматизация, GitHub
---

OpenHands — открытая платформа автономных агентов-разработчиков, начавшаяся как OpenDevin и выросшая в целый «центр управления» агентами. Сегодня это **Agent Canvas**: самоуправляемый хаб, который запускает собственного агента OpenHands, а заодно Claude Code, Codex, Gemini CLI и любых ACP-совместимых агентов в изолированных песочницах. Разберём запуск, подключение модели и сценарий «issue → фикс → pull request» по официальной документации на ноябрь 2026.

## Запуск

### Вариант 1: npm без песочницы (осторожно)

```bash
npm install -g @openhands/agent-canvas
agent-canvas
```

Требуется Node.js 24+ и `uv`. Предупреждение из официальных доков: агент получает полный доступ к файловой системе машины — для экспериментов на выделенной VM, не для рабочей машины с ключами.

### Вариант 2: Docker с песочницей (рекомендуется)

```bash
export PROJECTS_PATH="$HOME/projects"
mkdir -p "$PROJECTS_PATH"

docker run -it --rm \
  -p 127.0.0.1:8000:8000 \
  -e AGENT_CANVAS_ALLOW_LAN_SESSION_KEY=true \
  -v openhands-state:/home/openhands/.openhands \
  -v "${PROJECTS_PATH}:/projects" \
  ghcr.io/openhands/agent-canvas:1.46.0
```

Откройте `http://localhost:8000/canvas`. Именованный volume `openhands-state` сохраняет настройки и историю между пересозданиями контейнера. На Linux Docker Engine дайте пользователю с uid 10001 права на папку проектов. Порт публикуется только на loopback (`127.0.0.1`) — не открывайте его наружу без чтения self-hosting-документации.

### Вариант 3: отдельный контейнер на каждую задачу

```bash
OH_CONVERSATION_RUNTIME=docker agent-canvas
```

Каждый новый диалог стартует в собственном контейнере со своей песочницей — параллельные задачи не конфликтуют.

## Подключение модели

OpenHands работает с **любой моделью, поддерживаемой LiteLLM**. В базовых настройках — выпадающий список провайдеров (проверенные: OpenHands, Anthropic, OpenAI, Mistral AI). В расширенных настройках задаётся кастомная модель с префиксом провайдера в формате LiteLLM (например, `anthropic/claude-...`, `openai/gpt-...`), Base URL и API-ключ. Для часто используемых провайдеров есть официальные гайды.

Профили LLM позволяют держать несколько конфигураций и переключаться на лету командой `/model` — дешёвая модель для рутины, сильная для архитектуры. Для длинных сессий есть memory condensation: агент сжимает историю, сохраняя важное и снижая расход токенов.

## Что умеет агент

- **Терминал** — выполняет команды в песочнице, ставит зависимости, запускает тесты.
- **Браузер** — агент может открывать веб-интерфейс приложения и проверять результат руками «глазами» браузера.
- **Редактирование файлов** — правит код в примонтированном workspace (`/projects`).
- **Sandbox-изоляция** — каждый агент заперт в контейнере: запись только в свой workspace, наружу — по явным разрешениям.

## Сценарий: issue → fix → pull request

Готовые автоматизации — главная причина ставить OpenHands на сервер:

1. **Issue to Pull Request** — автоматизация следит за трекером задач (GitHub Issues и другие), по новому issue создаёт ветку, реализует фикс в песочнице и открывает pull request с описанием.
2. **GitHub PR Review Assistant** — автоматический ревью пул-реквестов отдельным агентом.
3. **GitHub Repository Monitor** — агент следит за событиями репозитория и запускает действия.
4. **Software Factory** — конвейер из четырёх независимых автоматизаций: разработка, ревью, тестирование, мердж.

Автоматизации подключают Slack, GitHub, Linear и Notion, запускаются по расписанию или вебхукам через Automation Server. Классический цикл: issue со стабильным репродьюсом → агент делает PR → человек делает код-ревью → мердж.

## Локальный режим против облачного

- **Локально/свой сервер:** полный контроль, данные и ключи у вас; можно держать общий Agent Server для команды (ревью и обновления зависимостей) и личные агенты на ноутбуке. Для производства — читать security-раздел self-hosting-документации.
- **OpenHands Cloud:** коммерческий хостинг тех же агентов — ноль администрирования, но данные и код уходят на чужую инфраструктуру. Есть также Enterprise-вариант.

## Что запомнить

- Установка: `npm install -g @openhands/agent-canvas` или Docker-образ `ghcr.io/openhands/agent-canvas` с портом только на loopback.
- Модель — любая через LiteLLM: провайдер из списка или кастомный `provider/model` + Base URL + ключ.
- Песочница — всегда: либо Docker-контейнер, либо честное понимание, что без неё агент имеет доступ ко всей файловой системе.
- Issue-to-PR, авторевью и Software Factory — готовые автоматизации, а не самописные скрипты.

## Полезные ссылки

- [Репозиторий OpenHands/OpenHands на GitHub](https://github.com/OpenHands/OpenHands)
- [Документация OpenHands](https://docs.openhands.dev)
- [Настройки LLM](https://docs.openhands.dev/openhands/usage/settings/llm-settings)
- [Автоматизация Issue to Pull Request](https://docs.openhands.dev/openhands/usage/agent-canvas/prebuilt/issue-to-pr)
- [Self-hosting и безопасность](https://docs.openhands.dev/openhands/usage/agent-canvas/backends)
