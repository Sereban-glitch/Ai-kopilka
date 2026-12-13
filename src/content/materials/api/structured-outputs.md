---
slug: structured-outputs
title: Structured Outputs: стабильный JSON от модели
description: Как получать из LLM гарантированно валидный JSON: strict-режим по JSON Schema у OpenAI, tool use у Anthropic, валидация через zod и pydantic, retry-паттерн и когда строгий вывод не нужен.
category: api
type: гайд
difficulty: средний
readingTime: 8
featured: false
dateAdded: 2026-09-30
tags: JSON, structured outputs, валидация, zod, pydantic
---

«Верни JSON» — самый ненадёжный контракт в работе с LLM. Модель оборачивает ответ в markdown-блок, забывает поле, меняет тип с числа на строку или добавляет комментарии. Когда вывод идёт в парсер или базу, один такой ответ ломает пайплайн. Structured outputs решают задачу на уровне API: схема задаётся заранее, модель генерирует под неё, приложение валидирует результат. Разберём инструменты и полный пример. Детали API — на момент публикации (ноябрь 2026), сверяйтесь с официальными доками.

## Почему свободная генерация ломается

Пока вы просите JSON обычным промптом, происходят три вещи:

1. **Формат не гарантируется**: «верни JSON» — инструкция, а не ограничение; модель может добавить `json`-забор, вступление или извинение.
2. **Схема дрейфует**: поле `age` приходит то числом, то строкой, `email` иногда отсутствует.
3. **Ошибка находится поздно**: вы узнаёте о проблеме при парсинге, когда токены уже оплачены и UI уже ждёт.

Structured outputs переносят контракт в API: вы передаёте JSON Schema, модель генерирует токены, совместимые со схемой, — на уровне сэмплирования, а не «старания».

## OpenAI: strict-режим по JSON Schema

В Chat Completions у OpenAI есть режим строгого структурированного вывода: параметр `response_format` со схемой и флагом `strict: true`. Требования к схеме в strict-режиме жёсткие: все свойства объявлены `required`, `additionalProperties: false`, типы из поддерживаемого подмножества JSON Schema (проверьте актуальный список в доках):

```python
from openai import OpenAI
import json

client = OpenAI()

schema = {
    "type": "json_schema",
    "json_schema": {
        "name": "person",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "company": {"type": "string"},
                "email": {"type": "string"},
                "role": {"type": "string", "enum": ["dev", "manager", "other"]}
            },
            "required": ["name", "company", "email", "role"],
            "additionalProperties": False
        }
    }
}

resp = client.chat.completions.create(
    model="gpt-4.1",  # любая модель с поддержкой structured outputs
    messages=[
        {"role": "system", "content": "Извлекай данные о человеке из текста."},
        {"role": "user", "content": "Письмо от Ивана: ivan@acme.ru, тимлид в Acme Corp"}
    ],
    response_format=schema,
)
person = json.loads(resp.choices[0].message.content)
print(person)
```

В strict-режиме модель обязана выдать объект, проходящий вашу схему; опциональные поля эмулируются через `type: ["string", "null"]`.

## Anthropic: структурированный вывод через tool use

У Anthropic исторический путь к строгому JSON — **tool use**: вы описываете инструмент, чей `input_schema` и есть ваша схема, и форсируете его вызов через `tool_choice`. Модель генерирует аргументы инструмента строго по схеме:

```python
from anthropic import Anthropic

client = Anthropic()

tools = [{
    "name": "save_person",
    "description": "Сохранить извлечённые данные о человеке",
    "input_schema": {
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "company": {"type": "string"},
            "email": {"type": "string"},
            "role": {"type": "string", "enum": ["dev", "manager", "other"]}
        },
        "required": ["name", "company", "email", "role"]
    }
}]

resp = client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    tools=tools,
    tool_choice={"type": "tool", "name": "save_person"},  # форсируем вызов
    messages=[{"role": "user", "content": "Письмо от Ивана: ivan@acme.ru, тимлид в Acme Corp"}],
)

block = next(b for b in resp.content if b.type == "tool_use")
person = block.input  # словарь, соответствующий input_schema
print(person)
```

У SDK и API Anthropic есть и отдельная страница документации про structured outputs — проверьте её для актуальных возможностей (например, нативного response_format).

## Валидация на вашей стороне: zod и pydantic

Даже со strict-режимом и tool use — валидируйте ответ у себя. Схема в API и ожидания кода расходятся при рефакторинге, а сеть между вами и моделью не идеальна.

**Python — pydantic** (валидация + приведение типов):

```python
from pydantic import BaseModel, EmailStr, ValidationError
from typing import Literal

class Person(BaseModel):
    name: str
    company: str
    email: EmailStr
    role: Literal["dev", "manager", "other"]

try:
    person = Person.model_validate(person_dict)
except ValidationError as e:
    print("Схема разошлась:", e.errors())
```

**TypeScript — zod**:

```ts
import { z } from "zod";

const PersonSchema = z.object({
  name: z.string(),
  company: z.string(),
  email: z.string().email(),
  role: z.enum(["dev", "manager", "other"]),
});

const result = PersonSchema.safeParse(personJson);
if (!result.success) {
  console.error("Схема разошлась:", result.error.issues);
}
```

Бонус: и pydantic, и zod генерируют JSON Schema из ваших моделей (`Person.model_json_schema()` / `zod-to-json-schema`) — одна декларация кормит и API-вызов, и валидацию.

## Retry-паттерн при провале валидации

Когда валидация всё-таки упала (модель без strict-поддержки, обрезанный ответ по max_tokens, странный edge-case) — не падайте, а возвращайте ошибку модели:

```python
import json

def extract_with_retry(client, text: str, attempts: int = 3):
    messages = [
        {"role": "system", "content": "Извлекай данные о человеке. Отвечай только JSON."},
        {"role": "user", "content": text},
    ]
    for i in range(attempts):
        resp = client.chat.completions.create(
            model="gpt-4.1", messages=messages, response_format={"type": "json_object"},
        )
        raw = resp.choices[0].message.content
        try:
            data = json.loads(raw)
            return Person.model_validate(data)
        except Exception as e:
            messages.append({"role": "assistant", "content": raw})
            messages.append({
                "role": "user",
                "content": f"Ответ не прошёл валидацию: {e}. Верни исправленный JSON по схеме.",
            })
    raise RuntimeError("Не удалось получить валидный JSON")
```

Правила retry: максимум 2–3 попытки (после третьей модель обычно топчется), в контекст передаётся конкретная ошибка валидации, а не «попробуй ещё», и всегда логируйте сырой ответ — это лучший источник данных о дрейфе схемы.

## Когда structured outputs не нужны

- **Свободный текст**: резюме, черновики писем — strict-режим тут только мешает.
- **Простая классификация**: бинарный выбор или короткий enum решаются обычным промптом с enum-значениями в схеме — уже structured, без тяжёлой обвязки.
- **Стриминг длинного текста**: если нужен потоковый ответ человеку, а не машине, JSON обёртка ломает UX.
- **Прототипы**: пока формат вывода меняется каждый день, быстрее ловить JSON регуляркой, чем переписывать схему.

## Грабли, о которых стоит знать заранее

- **Optional-поля в strict-режиме** объявляются как `"type": ["string", "null"]` и всё равно попадают в `required`: модель обязана вернуть ключ, пусть и со значением null. Это не баг, а следствие детерминированной генерации.
- **Обрезанный JSON** — вторая по частоте причина провала валидации: если `max_tokens` мал, модель физически не успевает закрыть объект. Лечится не ретраем, а увеличением лимита или сокращением входных данных.
- **Слишком амбициозная схема** — путь к странным ответам: десяток вложенных объектов со свободными строками порождает галлюцинации вглубь структуры. Держите схему плоской, а enum — коротким; если данных много, лучше два последовательных вызова с простой схемой, чем один с монстром.
- **Кириллица и пробелы** валидны везде, но имена полей оставляйте латиницей: меньше сюрпризов при сериализации между языками.

## Что запомнить

- Контракт JSON задаётся схемой в API, а не просьбой в промпте: strict-режим у OpenAI, tool use с `tool_choice` у Anthropic.
- Валидируйте на своей стороне всегда: pydantic в Python, zod в TypeScript; schema-from-code — одна декларация на оба конца.
- Retry: до трёх попыток, в контекст — текст ошибки валидации, сырые ответы — в логи.
- Structured outputs — для машиночитаемых данных; человеку оставьте свободный текст.

## Полезные ссылки

- [Structured outputs у Anthropic](https://docs.claude.com/en/docs/agents-and-tools/tool-use/structured-outputs)
- [Tool use у Anthropic](https://docs.claude.com/en/docs/agents-and-tools/tool-use/overview)
- [Документация OpenAI](https://platform.openai.com/docs/)
- [zod — валидация схем в TypeScript](https://zod.dev)
- [pydantic — валидация данных в Python](https://docs.pydantic.dev)
