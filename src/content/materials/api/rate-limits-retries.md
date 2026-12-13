---
slug: rate-limits-retries
title: Лимиты и ретраи: backoff, rate limits, очереди запросов
description: Как переживать HTTP 429 и 5xx от LLM API: типы лимитов, экспоненциальный backoff с джиттером, Retry-After, токен-бакет на своей стороне и когда переходить на несколько провайдеров.
category: api
type: гайд
difficulty: средний
readingTime: 8
featured: false
dateAdded: 2026-09-18
tags: rate limits, ретраи, backoff, 429, очередь
---

Любой нетривиальный проект на LLM API упирается в лимиты раньше, чем в бюджеты: батч-обработка 500 документов упирается в запросы в минуту, длинные контексты — в токены в минуту, ночные пайплайны — в дневные квоты. Хорошая новость: 90% проблем решаются тремя приёмами — корректным retry, локальной очередью и распределением нагрузки. Разберём с рабочим кодом на Python и TypeScript.

## Типы лимитов

| Лимит | Что считает | Как проявляется превышение |
| --- | --- | --- |
| **RPM** (requests per minute) | Количество запросов | 429 уже на 21-м запросе в минуту |
| **TPM** (tokens per minute) | Входные + выходные токены | 429 на двух больших запросах, хотя RPM свободен |
| **Дневные квоты** | Запросы или токены в сутки | 429 до конца суток или мягкая деградация |

У каждого провайдера лимиты считаются по-своему: по организации, проекту или ключу. Пример из документации OpenRouter: бесплатные модели ограничены ~20 запросами в минуту и дневной квотой, зависящей от истории пополнений, а счётчики доступны через `GET /api/v1/key`. У Anthropic лимиты растут с tier'ами и настраиваются в консоли; HTTP-ответы содержат заголовки `anthropic-ratelimit-*` (проверьте актуальный формат в docs.claude.com/en/api/errors).

## 429 и 5xx: что говорит протокол

- **429 Too Many Requests** — вы упёрлись в rate limit. Обязательный спутник — заголовок `Retry-After` (секунды или HTTP-date): это не подсказка, а контракт. Пока `Retry-After` не истёк, повтор бессмыслен.
- **5xx** — проблема на стороне провайдера. Ретраи уместны, но с ограничением попыток: если сервис лежит, десять повторов лишь добавят очередь.
- **Осторожно с 400/401/403**: это не ретраибельные ошибки — повтор даст тот же результат. Ретраим только 408, 409 (иногда), 429 и 5xx.

## Экспоненциальный backoff с джиттером

Схема: ждать 1с, 2с, 4с, 8с... между попытками, плюс случайный разброс (джиттер), чтобы пачка параллельных клиентов не синхронизировалась в «волну» повторов.

**Python:**

```python
import random
import time

def retry_with_backoff(func, max_attempts: int = 6, base: float = 1.0,
                       cap: float = 60.0, retryable=(429, 500, 502, 503, 504)):
    for attempt in range(1, max_attempts + 1):
        try:
            return func()
        except Exception as e:
            status = getattr(e, "status_code", None)
            if status is not None and status not in retryable:
                raise  # не ретраибельная ошибка
            if attempt == max_attempts:
                raise
            # exponential backoff + full jitter
            delay = random.uniform(0, min(cap, base * 2 ** (attempt - 1)))
            # если провайдер прислал Retry-After — уважаем его
            retry_after = getattr(e, "response_headers", {}).get("retry-after")
            if retry_after:
                delay = max(delay, float(retry_after))
            time.sleep(delay)
```

**TypeScript:**

```ts
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxAttempts = 6,
  baseMs = 1000,
): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (e: any) {
      const status = e?.status ?? e?.response?.status;
      const retryable = [408, 429, 500, 502, 503, 504].includes(status);
      if (!retryable || attempt === maxAttempts) throw e;

      const retryAfter = Number(e?.response?.headers?.["retry-after"] ?? 0);
      const backoff = Math.random() * Math.min(60000, baseMs * 2 ** (attempt - 1));
      await new Promise((r) => setTimeout(r, Math.max(backoff, retryAfter * 1000)));
    }
  }
  throw new Error("unreachable");
}
```

Оба варианта уважают `Retry-After` и бросают исключение на неретраибельных статусах. В Python-проектах не пишите это руками для HTTP-клиентов — `urllib3.util.Retry` умеет backoff из коробки (см. ссылки); собственный код нужен в основном вокруг SDK, где Retry-семантика скрыта.

## Токен-бакет: очередь на своей стороне

Retry реагирует на проблему; очередь её предотвращает. Классическая реализация — **token bucket**: бакет наполняется со скоростью лимита, каждый запрос забирает токен, нет токена — ждём.

```python
import asyncio
import time

class TokenBucket:
    def __init__(self, rate: float, burst: int = 1):
        self.rate = rate          # токенов в секунду (RPM / 60)
        self.capacity = burst     # максимальный запас
        self.tokens = float(burst)
        self.updated = time.monotonic()
        self.lock = asyncio.Lock()

    async def acquire(self):
        async with self.lock:
            while True:
                now = time.monotonic()
                self.tokens = min(
                    self.capacity,
                    self.tokens + (now - self.updated) * self.rate,
                )
                self.updated = now
                if self.tokens >= 1:
                    self.tokens -= 1
                    return
                await asyncio.sleep((1 - self.tokens) / self.rate)

# лимит 60 RPM -> 1 запрос в секунду
bucket = TokenBucket(rate=60 / 60, burst=5)

async def limited_request(make_request):
    await bucket.acquire()
    return await make_request()
```

Такая очередь держит вас под потолком, а не в режиме «залп → 429 → штрафная пауза». Для TPM считайте токены вместо запросов: забирайте из бакета оценку `prompt_tokens + max_tokens` до вызова.

## Несколько ключей и провайдеров

Когда упёрлись в потолок одного провайдера:

1. **Несколько ключей одной организации** помогают, только если лимиты считаются на ключ, а не на организацию. У OpenRouter лимиты глобальны по аккаунту — дополнительные ключи ничего не меняют; у Anthropic и OpenAI проверяйте, к чему привязаны лимиты в вашем тарифе.
2. **Несколько провайдеров** — честное масштабирование: одна и та же модель у разных вендоров (или через агрегаторы вроде OpenRouter с fallback-провайдерами). Стратегия: основной провайдер, при устойчивых 429 — переключение на резервного, при возвращении норм — обратно.
3. **Приоритизация запросов**: интерактивный трафик — мимо очереди с высоким приоритетом, батч-обработка — фоновым воркером на остатке лимита.

## Идемпотентность

Повтор запроса после таймаута безопасен, только если операция идемпотентна. Чистое чтение (chat completion без побочных эффектов у вас) — ретраить можно всегда. Если результат запроса запускает что-то необратимое (платёж, создание записи), передавайте **idempotency key** и обеспечьте на своей стороне дедупликацию: второй запрос с тем же ключом должен вернуть сохранённый результат, а не создавать дубль. Anthropic поддерживает заголовок `anthropic-idempotency-key` на отдельных эндпоинтах; общий паттерн — генерировать UUID на логическую операцию до первого вызова.

## Что запомнить

- Лимиты трёх типов — RPM, TPM, дневные; смотрите не в код, а в заголовки ответов и эндпоинты провайдера.
- Ретраим только 408/429/5xx; `Retry-After` — обязательный к уважению контракт.
- Backoff — экспоненциальный, с полным джиттером и потолком ожидания.
- Токен-бакет локально дешевле, чем платить штрафные 429; для TPM считайте токены, не запросы.
- Несколько ключей помогают только там, где лимит на ключ; масштабирование по-настоящему — через нескольких провайдеров и приоритизацию трафика.
- Мутации защищайте идемпотентными ключами до первого ретрая.

## Полезные ссылки

- [Обработка ошибок и rate limits в API Anthropic](https://docs.claude.com/en/api/errors)
- [Лимиты OpenRouter (официальные доки)](https://openrouter.ai/docs/api-reference/limits)
- [Документация OpenAI](https://platform.openai.com/docs/)
- [urllib3.util.Retry — готовый backoff для Python](https://urllib3.readthedocs.io/en/stable/reference/urllib3.util.html)
