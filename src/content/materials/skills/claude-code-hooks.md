---
slug: claude-code-hooks
title: Hooks в Claude Code: автоматизация без расхода токенов
description: Как настроить hooks в Claude Code: детерминированные shell-команды на события жизненного цикла — автоформат, блокировка опасных команд и уведомления без единого токена.
category: skills
type: гайд
difficulty: продвинутый
readingTime: 8
featured: false
dateAdded: 2026-10-15
tags: Claude Code, hooks, автоматизация, settings.json, безопасность
---

Есть класс задач, которые агент решает расточительно: прогнать линтер после каждой правки, отрезать хвост у трёхтысячестрочного лога, не дать выполнить `rm -rf`. Каждый такой шаг можно поручить модели — и платить токенами, а можно повесить на **hook**: shell-команда, которая детерминированно выполняется на событии жизненного цикла Claude Code. Hooks не вызывают модель вообще — **ноль токенов**, миллисекунды вместо секунд. Ниже — устройство системы и три готовых рецепта. Синтаксис сверен с официальной документацией на момент публикации (ноябрь 2026).

## Как устроены hooks

Конфигурация — JSON в settings-файлах. Три уровня вложенности:

1. **Событие** — точка жизненного цикла: `PreToolUse`, `PostToolUse`, `Stop`, `Notification` и другие.
2. **Matcher-группа** — фильтр: например, «только для инструмента Bash» или `"Edit|Write"`.
3. **Handler** — сама команда (type: command), HTTP-эндпоинт, вызов MCP-инструмента или промпт.

Где определять:

| Файл | Область действия | Шарится |
| --- | --- | --- |
| `~/.claude/settings.json` | Все ваши проекты | Нет |
| `.claude/settings.json` | Один проект | Да, коммитится в репозиторий |
| `.claude/settings.local.json` | Один проект, лично ваш | Нет, gitignored |
| Хуки плагина (`hooks/hooks.json`) | Пока плагин включён | Да |

Полный список событий в официальных доках включает, помимо перечисленных: `SessionStart`, `UserPromptSubmit`, `PermissionRequest`, `PostToolUseFailure`, `SubagentStart`/`SubagentStop`, `PreCompact`/`PostCompact`, `FileChanged`, `TaskCompleted` и другие — список расширяется, сверяйтесь с референсом.

Скрипту hook-события на stdin приходит JSON с описанием вызова инструмента; ответ скрипт пишет в stdout. Для `PreToolUse` можно вернуть решение `permissionDecision: "deny"` — и Claude Code заблокирует вызов ещё до запуска.

## Рецепт 1: автоформат и линт после правки файла

Событие `PostToolUse` с matcher `Edit|Write` срабатывает после каждого изменения файла моделью. Конфигурация в `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "/path/to/lint-check.sh"
          }
        ]
      }
    ]
  }
}
```

Скрипт читает JSON, берёт имя файла и запускает форматирование:

```bash
#!/bin/bash
# .claude/hooks/lint-check.sh
input=$(cat)
file=$(echo "$input" | jq -r '.tool_input.file_path // empty')

if [ -n "$file" ] && [[ "$file" == *.ts ]]; then
  npx prettier --write "$file" >/dev/null 2>&1
  npx eslint --fix "$file" >/dev/null 2>&1
fi

exit 0
```

Не забудьте `chmod +x .claude/hooks/lint-check.sh`. Модель получает уже отформатированный файл и не тратит отдельные итерации на «исправь стиль».

## Рецепт 2: блокировка опасных команд

`PreToolUse` с matcher `Bash` перехватывает команды до исполнения. Официальный пример — блокировщик `rm -rf`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.sh"
          }
        ]
      }
    ]
  }
}
```

```bash
#!/bin/bash
# .claude/hooks/block-rm.sh
COMMAND=$(jq -r '.tool_input.command')

if echo "$COMMAND" | grep -q 'rm -rf'; then
  jq -n '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: "Destructive command blocked by hook"
    }
  }'
else
  exit 0
fi
```

Тот же паттерн работает для любых опасных паттернов: `DROP TABLE`, `git push --force`, `kubectl delete`. Упомянутый в доках фильтр `if: "Bash(rm *)"` сужает срабатывание ещё до скрипта.

Родственный приём — **переписывание ввода**: `PreToolUse`-хук возвращает `updatedInput`, и команда модифицируется до запуска. Официальный пример из документации по расходам — обрезка вывода тестов до последних 100 строк: скрипт проверяет, что команда — тест-раннер, и добавляет `| tail -n 100`. Тридцать тысяч токен-мусора превращаются в пару сотен.

## Рецепт 3: уведомление при завершении задачи

Событие `Notification` срабатывает, когда Claude Code посылает уведомления: например, `permission_prompt` — ждёт вашего подтверждения около шести секунд, или `idle_prompt` — ответ завершён, а вы молчите около минуты. Hook на `Stop` ловит конец хода модели.

```json
{
  "hooks": {
    "Notification": [
      {
        "matcher": "permission_prompt",
        "hooks": [
          { "type": "command", "command": "notify-send 'Claude Code' 'Ждёт подтверждения инструмента'" }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "printf '\\a'" }
        ]
      }
    ]
  }
}
```

На macOS вместо `notify-send` — `osascript -e 'display notification "..." with title "Claude Code"'`. Теперь долгая сборка не превращается в «когда я вернусь к терминалу, там всё зависло».

## Отладка и ограничения

- `/hooks` — список всех активных хуков по событиям.
- `claude --debug-file ./claude-debug.txt` — лог, в котором видно срабатывание и вывод каждого хука.
- Правки в settings.json подхватываются файловым вотчером без перезапуска.
- Командные хуки имеют таймаут (по умолчанию 60 секунд); не дождались — процесс убивается. Долгие операции запускайте с `async: true`.
- `"disableAllHooks": true` в settings отключает все хуки разом — удобно для изоляции проблемы.

> Hooks выполняются на вашей машине с вашими правами. Хук из чужого репозитория — это исполняемый код: читайте скрипты до того, как принять settings.json проекта.

## Что запомнить

- Hooks = shell-команды на события жизненного цикла; модель не вызывается — токены не тратятся.
- Три уровня конфигурации: событие → matcher → handler; лежит в settings.json (user/project/local).
- `PostToolUse` + `Edit|Write` — автоформат; `PreToolUse` + deny — блокировка; `Notification`/`Stop` — уведомления.
- `updatedInput` в PreToolUse умеет переписывать команду — так режут шумный вывод тестов.
- Отладка: `/hooks` и `--debug-file`.

## Полезные ссылки

- [Hooks reference — официальный референс](https://code.claude.com/docs/en/hooks)
- [Hooks guide — быстрый старт с примерами](https://code.claude.com/docs/en/hooks-guide)
- [Управление расходами через hooks](https://code.claude.com/docs/en/costs)
- [Настройки Claude Code](https://code.claude.com/docs/en/settings)
