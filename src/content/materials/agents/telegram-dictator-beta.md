---
slug: telegram-dictator-beta
title: Голосовые агенты в Telegram: диктуем задачи, получаем результат
description: Голос в Telegram — самый быстрый способ поставить задачу ИИ-агенту. Собираем своего голосового ассистента на Python: python-telegram-bot, faster-whisper для транскрипции и LLM через Ollama или OpenRouter.
category: agents
type: обзор
difficulty: средний
readingTime: 6
featured: false
dateAdded: 2026-09-28
tags: Telegram, голосовые агенты, Python, faster-whisper, Ollama
---

Идея простая: держишь кнопку голосового в Telegram, наговариваешь задачу — агент расшифровывает, думает и отвечает. Никаких отдельных приложений, всё в мессенджере, который открыт всегда. Обзор разбирает, как устроен такой конвейер, и даёт рабочий каркас на Python. Забегая вперёд: готовые решения тоже существуют — например, Nod (персональный агент от n8n) принимает голосовые в Telegram-канале из коробки, — но свой бот даёт полный контроль над моделью и данными.

## Как устроен голосовой агент

Конвейер из четырёх шагов:

1. **Приём.** Telegram Bot API отдаёт голосовое сообщение как файл OGG/OPUS (голосовые короткие — до пары минут).
2. **Транскрипция.** Локально через faster-whisper (CTranslate2-порт Whisper) или через API (OpenAI, Google).
3. **Обдумывание.** LLM: Ollama на своей машине или любая модель через OpenRouter.
4. **Ответ.** Текстом, а при желании — озвученным голосовым (TTS за рамками каркаса).

Задержка целиком зависит от шагов 2–3: faster-whisper модели `small`/`medium` на средней машине расшифруют минуту речи за секунды, а ответ локальной модели через Ollama идёт стримингом.

## Каркас на Python

Зависимости: `pip install python-telegram-bot faster-whisper openai`. Бот через @BotFather, токен в переменной окружения.

```python
import os
import tempfile

from faster_whisper import WhisperModel
from openai import OpenAI
from telegram import Update
from telegram.ext import (
    Application, CommandHandler, MessageHandler, filters, ContextTypes
)

TELEGRAM_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]

# Локальная транскрипция
whisper = WhisperModel("small", device="cpu", compute_type="int8")

# LLM: Ollama локально. Для OpenRouter замените base_url и ключ.
llm = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")

SYSTEM = "Ты личный ассистент. Тебе диктуют задачи голосом. Отвечай кратко и по делу."

def transcribe(path: str) -> str:
    segments, _ = whisper.transcribe(path, language="ru")
    return " ".join(s.text for s in segments).strip()

def ask_llm(text: str) -> str:
    resp = llm.chat.completions.create(
        model="qwen3:8b",
        messages=[
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": text},
        ],
    )
    return resp.choices[0].message.content

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text("Наговори задачу голосовым сообщением.")

async def voice(update: Update, context: ContextTypes.DEFAULT_TYPE):
    msg = await update.message.reply_text("Слушаю…")
    file = await update.message.voice.get_file()
    with tempfile.NamedTemporaryFile(suffix=".ogg") as tmp:
        await file.download_to_drive(tmp.name)
        text = transcribe(tmp.name)
    await msg.edit_text(f"Распознал: {text}")
    await update.message.reply_text(ask_llm(text))

app = Application.builder().token(TELEGRAM_TOKEN).build()
app.add_handler(CommandHandler("start", start))
app.add_handler(MessageHandler(filters.VOICE, voice))
app.run_polling()
```

Код проверяем на актуальных версиях: python-telegram-bot 22.x, faster-whisper 1.2.x (на ноябрь 2026). Что здесь существенно: `filters.VOICE` отделяет голосовые от видео-кружков (`filters.VIDEO_NOTE`), а транскрипция и вызов LLM — синхронные функции, которые PTB выполняет в потоках, не блокируя приём сообщений.

## Практические наблюдения

- **`small` — рабочий минимум для русского**, `medium` заметно точнее на терминах; `int8` на CPU — разумный компромисс скорости и качества.
- **Приватность решается локальным стеком**: faster-whisper + Ollama — ни аудио, ни текст не покидают вашу машину. OpenRouter/облачные LLM — быстрее и умнее, но данные уходят к провайдеру.
- **Разграничивайте пользователей**: добавьте проверку `update.effective_user.id` по allowlist, иначе ботом воспользуется кто угодно, кто найдёт его.
- **Голосовые — не только задачи**: тот же конвейер озвучивает заметки в Obsidian, создаёт тикеты или триггерит n8n-workflow по ключевым словам.

## Что запомнить

- Конвейер: голосовое OGG → faster-whisper → LLM (Ollama/OpenRouter) → ответ в чат.
- Каркас на python-telegram-bot умещается в 60 строк и расширяется в любую сторону.
- Локальный стек даёт приватность; облачный — качество и скорость.
- Готовые альтернативы: Nod принимает голосовые в Telegram из коробки — свой бот нужен там, где важен контроль.

## Полезные ссылки

- [python-telegram-bot — документация](https://docs.python-telegram-bot.org)
- [faster-whisper на GitHub](https://github.com/SYSTRAN/faster-whisper)
- [Ollama — официальный сайт](https://ollama.com)
- [Telegram Bot API — официальная документация](https://core.telegram.org/bots/api)
- [Nod: голосовые в Telegram-канале](https://nod.n8n.io/docs/use/channels/)
