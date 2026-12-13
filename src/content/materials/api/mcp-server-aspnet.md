---
slug: mcp-server-aspnet
title: Read-only MCP-сервер на ASP.NET Core
description: Как собрать MCP-сервер на C# с официальным SDK ModelContextProtocol.AspNetCore: инструменты через атрибуты, принцип только чтение, Streamable HTTP и подключение к Claude Code, Codex и Qwen Code.
category: api
type: гайд
difficulty: продвинутый
readingTime: 12
featured: false
dateAdded: 2026-09-09
tags: MCP, ASP.NET Core, C#, Model Context Protocol, инструменты
---

Задача типичная: дать агенту доступ к базе данных или внутреннему API, но не дать ему ничего сломать. Решение — **MCP-сервер в режиме read-only**: отдельный процесс с инструментами только для чтения, который агент вызывает по протоколу Model Context Protocol. Для .NET есть официальный SDK (github.com/modelcontextprotocol/csharp-sdk), и на ASP.NET Core сервер собирается за вечер. В гайде — рабочий код, паттерн read-only и подключение клиентов. Синтаксис сверен с официальной документацией SDK на момент публикации (ноябрь 2026).

## Пакеты SDK

SDK поставляется тремя NuGet-пакетами — берите под задачу:

| Пакет | Когда |
| --- | --- |
| `ModelContextProtocol.Core` | Только клиент или низкоуровневый сервер, минимум зависимостей |
| `ModelContextProtocol` | stdio-сервер или клиент; hosting, DI, атрибутная регистрация инструментов |
| `ModelContextProtocol.AspNetCore` | HTTP-сервер на ASP.NET Core (наш случай) |

## Каркас сервера

Создайте проект и добавьте пакет:

```bash
dotnet new web -n ReadOnlyMcp
cd ReadOnlyMcp
dotnet add package ModelContextProtocol.AspNetCore
```

`Program.cs` — минимальный API с маппингом MCP:

```csharp
using ReadOnlyMcp.Tools;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddMcpServer()
    .WithHttpTransport(options =>
    {
        // Stateless-режим рекомендован для серверов, которым не нужны
        // запросы сервер->клиент (sampling, elicitation)
        options.Stateless = true;
    })
    .WithToolsFromAssembly();

var app = builder.Build();

app.MapMcp();

app.Run("http://localhost:3001");
```

`WithToolsFromAssembly()` находит все классы с `[McpServerToolType]` и регистрирует каждый метод `[McpServerTool]` как инструмент. Промпты и ресурсы работают так же: `[McpServerPromptType]`/`[McpServerPrompt]`, `[McpServerResourceType]`/`[McpServerResource]`.

## Инструменты через атрибуты

Простой пример из документации SDK:

```csharp
using System.ComponentModel;
using ModelContextProtocol.Server;

[McpServerToolType]
public static class EchoTool
{
    [McpServerTool, Description("Echoes the message back to the client.")]
    public static string Echo(string message) => $"hello {message}";
}
```

Теперь — реальный кейс: read-only доступ к базе через Dapper. Ключевая идея паттерна — **на уровне кода не существует инструментов, способных изменить данные**. Никаких «execute arbitrary sql»: только заранее определённые SELECT-запросы с параметрами.

```csharp
using System.ComponentModel;
using Dapper;
using Microsoft.Data.Sqlite;
using ModelContextProtocol.Server;

[McpServerToolType]
public static class CatalogTools
{
    private const string ConnString =
        "Data Source=/data/catalog.db;Mode=ReadOnly";

    [McpServerTool]
    [Description("Возвращает список таблиц базы с количеством строк.")]
    public static async Task<List<TableInfo>> ListTables()
    {
        await using var conn = new SqliteConnection(ConnString);
        var rows = await conn.QueryAsync<TableInfo>(@"
            SELECT name AS TableName FROM sqlite_master
            WHERE type = 'table' AND name NOT LIKE 'sqlite_%'");
        return rows.ToList();
    }

    [McpServerTool]
    [Description("Возвращает схему таблицы: колонки и типы.")]
    public static async Task<List<ColumnInfo>> DescribeTable(
        [Description("Имя таблицы")] string table)
    {
        if (!System.Text.RegularExpressions.Regex
                .IsMatch(table, @"^[A-Za-z_][A-Za-z0-9_]*$"))
            throw new ArgumentException("Недопустимое имя таблицы");

        await using var conn = new SqliteConnection(ConnString);
        return (await conn.QueryAsync<ColumnInfo>(
            $"PRAGMA table_info({table});")).ToList();
    }

    [McpServerTool]
    [Description("Выполняет SELECT-запрос. Разрешены только чтение, LIMIT обязателен, максимум 500 строк.")]
    public static async Task<List<dynamic>> Query(
        [Description("SELECT-запрос с LIMIT")] string sql)
    {
        var normalized = sql.Trim().TrimEnd(';').ToLowerInvariant();
        if (!normalized.StartsWith("select") ||
            normalized.Contains("insert") || normalized.Contains("update") ||
            normalized.Contains("delete") || normalized.Contains("drop") ||
            normalized.Contains("alter") || normalized.Contains("create") ||
            !normalized.Contains("limit"))
        {
            throw new ArgumentException(
                "Разрешён только SELECT с обязательным LIMIT");
        }

        await using var conn = new SqliteConnection(ConnString);
        var rows = await conn.QueryAsync(
            sql + " LIMIT 500", commandTimeout: 10);
        return rows.Take(500).ToList();
    }
}

public record TableInfo(string TableName);
public record ColumnInfo(string Name, string Type);
```

Три уровня защиты складываются в паттерн безопасного агента:

1. **Строка подключения** с `Mode=ReadOnly` — даже ошибочный SQL не запишет данные.
2. **Белый список форм** — SELECT + LIMIT, blacklist мутирующих ключевых слов, обрезка результата (заодно и токены агента не раздуваем).
3. **Валидация идентификаторов** регуляркой вместо интерполяции имён.

Внимание на **Description** у каждого инструмента и параметра: агент выбирает инструменты и подставляет аргументы, ориентируясь на эти описания. Расплывчатое описание = неверные вызовы. Пишите в описании, что инструмент делает, когда его применять и какие ограничения есть.

## Транспорт: Streamable HTTP

`WithHttpTransport` поднимает Streamable HTTP — современный транспорт MCP поверх обычного HTTP с опциональным SSE-стримом. Stateless-режим проще масштабируется (нет сессионного состояния между запросами), stateful нужен, только если сервер сам запрашивает у клиента sampling или elicitation.

Две настройки безопасности из официальной документации:

- **Валидация Host**: Kestrel по умолчанию не проверяет заголовок Host. Для локального сервера ограничьте `AllowedHosts` петлёй (`localhost`), для продакшена — точным публичным именем. Это защита от DNS rebinding.
- **CORS**: включайте только если браузерные клиенты реально будут ходить на сервер напрямую.

```json
{
  "AllowedHosts": "localhost"
}
```

## Подключение клиентов

Сервер живёт на `http://localhost:3001` — регистрируем его в агентах.

Claude Code:

```bash
claude mcp add --transport http catalog http://localhost:3001/mcp
```

Qwen Code:

```bash
qwen mcp add --transport http catalog http://localhost:3001/mcp
```

Codex CLI — секция MCP в конфиге (`~/.codex/config.toml`), формат смотрите в актуальной документации Codex:

```toml
[mcp_servers.catalog]
url = "http://localhost:3001/mcp"
```

После подключения у агента появляются инструменты `list_tables`, `describe_table`, `query` — фраза «посмотри структуру таблицы orders и найди топ-10 клиентов» превращается в осмысленную последовательность вызовов без единого доступа на запись.

Проверить сервер руками можно тем же протоколом (JSON-RPC поверх HTTP):

```bash
curl -X POST http://localhost:3001/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize",
       "params":{"protocolVersion":"2025-03-26",
                 "capabilities":{},
                 "clientInfo":{"name":"curl","version":"0"}}}'
```

## Эксплуатация: аудит, деплой, развитие

Пара решений, которые пригодятся сразу после первого рабочего дня сервера:

- **Логирование вызовов.** Оберните инструменты в простую обёртку, пишущую в лог имя инструмента, аргументы и время выполнения — без содержимого ответа, если данные чувствительные. При разборе «что натворил агент в 3 часа ночи» этот лог бесценен, и это дешевле трейсинга на уровне протокола.
- **Деплой.** ASP.NET Core-приложение упаковывается как обычно: `dotnet publish` и systemd-юнит, или Docker-образ. Для доступа извне ставьте reverse proxy (nginx/Caddy) с TLS и ограничением методов; MCP-клиенты говорят обычным POST.
- **Развитие до read-write.** Если позже понадобятся мутации — не расширяйте существующие инструменты, а добавьте отдельный сервер (или отдельный класс инструментов) с собственным набором правил: явные описания последствий, обязательные параметры вида `confirm: true`, логирование мутаций. Смешивать чтение и запись в одном инструменте — путь к «агент обновил не ту таблицу».
- **Версионирование.** Изменение описаний и схем инструментов меняет поведение агентов без изменения вашего кода: держите описание инструментов под тестом хотя бы ревью глазами — модель реагирует на текст так же чувствительно, как код на API.

## Что запомнить

- Официальный C# SDK: `ModelContextProtocol.AspNetCore` для HTTP, инструменты — атрибуты `[McpServerToolType]`/`[McpServerTool]`.
- Read-only — это архитектура: строка подключения ReadOnly, SELECT-only с whitelist, лимит строк, валидация идентификаторов.
- Description инструментов и параметров — интерфейс для агента; пишите конкретно.
- Транспорт Streamable HTTP, stateless по умолчанию; ограничивайте AllowedHosts.
- Подключение: `claude mcp add --transport http ...`, `qwen mcp add --transport http ...`, у Codex — TOML-конфиг.

## Полезные ссылки

- [Официальный C# SDK Model Context Protocol](https://github.com/modelcontextprotocol/csharp-sdk)
- [Документация C# SDK (getting started, пакеты, примеры)](https://csharp.sdk.modelcontextprotocol.io/)
- [Спецификация Model Context Protocol](https://modelcontextprotocol.io)
- [MCP в Claude Code](https://code.claude.com/docs/en/mcp)
- [MCP в Qwen Code](https://qwenlm.github.io/qwen-code-docs/en/users/features/mcp/)
