---
slug: vllm-server-guide
title: Свой сервер vLLM: поднимаем production-инференс
description: Полный гайд по vLLM: установка, OpenAI-совместимый сервер, ключевые флаги запуска, память GPU, Docker, бенчмаркинг и честное сравнение с Ollama.
category: api
type: гайд
difficulty: продвинутый
readingTime: 12
featured: false
dateAdded: 2026-10-28
tags: vLLM, инференс, GPU, self-hosted, OpenAI API
---

Когда локальная модель нужна одному разработчику — хватает Ollama. Когда ту же модель должны дёргать параллельно десятки запросов — CI-пайплайн, батч-обработка документов, чат-бот с пиками нагрузки — нужен **vLLM**: эталонный open-source движок инференса с PagedAttention и continuous batching. Сервер vLLM говорит на OpenAI API, поэтому клиенты не меняют код. Разберём установку, флаги, память, Docker и бенчмарки. Всё сверено с docs.vllm.ai на момент публикации (ноябрь 2026).

## Почему vLLM быстрый

Две ключевые технологии:

- **PagedAttention** — KV-кэш хранится страницами, как память в ОС, а не непрерывными блоками. Нет фрагментации, «раздутые» последовательности не резервируют память заранее — реально полезная ёмкость кэша вырастает в разы.
- **Continuous batching** — новые запросы встают в батч не «после того, как прошлый батч завершился», а в момент освобождения слота. На смешанной нагрузке это разница между «GPU простаивает» и «GPU загружен».

Плюс: тензорный параллелизм на несколько GPU, квантование, LoRA-адаптеры, speculative decoding, prefix caching — полный список фич в официальной документации.

## Требования

- ОС: Linux (основной путь); на Apple Silicon есть vLLM-Metal.
- Python 3.11–3.14.
- GPU: NVIDIA CUDA, AMD ROCm, Intel XPU; отдельные сборки для Google TPU (пакет `vllm-tpu`) и Ascend NPU.
- Драйверы CUDA/ROCm свежих версий — сверяйте матрицу в installation guide.

## Установка

Рекомендуемый путь через uv:

```bash
uv venv --python 3.14 --seed
source .venv/bin/activate
uv pip install vllm --torch-backend=auto
vllm download-kernels
```

`--torch-backend=auto` позволяет uv самому выбрать индекс PyTorch под установленную версию драйвера CUDA. Команда `vllm download-kernels` заранее скачивает предкомпилированные ядра — без них первый запуск на GPU Hopper и новее может потратить несколько минут на компиляцию. Классический pip тоже работает: `pip install vllm`.

Проверить установку без создания окружения:

```bash
uv run --with vllm vllm --help
```

## Запуск OpenAI-совместимого сервера

Одна команда — и у вас продакшен-сервер:

```bash
vllm serve Qwen/Qwen2.5-1.5B-Instruct
```

По умолчанию сервер поднимается на `http://localhost:8000`, эндпоинты — `/v1/models`, `/v1/chat/completions`, `/v1/completions`. Адрес меняется флагами `--host` и `--port`. Авторизация:

```bash
vllm serve Qwen/Qwen2.5-1.5B-Instruct --api-key "YOUR_API_KEY"
# или через переменную окружения
VLLM_API_KEY="YOUR_API_KEY" vllm serve Qwen/Qwen2.5-1.5B-Instruct
```

Флаг `--api-key` принимает несколько ключей — удобно для ротации.

Проверка:

```bash
curl http://localhost:8000/v1/models

curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "Qwen/Qwen2.5-1.5B-Instruct",
    "messages": [
      {"role": "system", "content": "You are a helpful assistant."},
      {"role": "user", "content": "Расскажи про PagedAttention в двух предложениях."}
    ],
    "max_tokens": 200
  }'
```

Клиенты OpenAI SDK подключаются сменой base_url:

```python
from openai import OpenAI

client = OpenAI(api_key="YOUR_API_KEY", base_url="http://localhost:8000/v1")
resp = client.chat.completions.create(
    model="Qwen/Qwen2.5-1.5B-Instruct",
    messages=[{"role": "user", "content": "Проверка"}],
)
print(resp.choices[0].message.content)
```

Один сервер хостит одну модель; для нескольких моделей поднимайте по процессу на порт (или смотрите vLLM-стеки для мульти-модельности).

## Ключевые флаги

| Флаг | Зачем | По умолчанию |
| --- | --- | --- |
| `--max-model-len` | Потолок длины контекста (запрос + ответ). Ломается на длинных промптах — режьте осознанно | Из конфига модели |
| `--gpu-memory-utilization` | Доля VRAM, которую vLLM может занять (веса + KV-кэш) | 0.9 |
| `--quantization` | Загрузка квантованной версии: awq, gptq, fp8 и другие | без квантования |
| `--served-model-name` | Имя модели в API, отличное от HuggingFace ID | ID модели |
| `--enable-prefix-caching` | Кэш общих префиксов промптов — большая экономия на агентных нагрузках | зависит от версии |
| `--tensor-parallel-size` | Шардирование модели на N GPU | 1 |

Арифметика памяти, чтобы не гадать: модель 7B в fp16 — это ~14 ГБ под веса. На GPU 24 ГБ при `--gpu-memory-utilization 0.9` движку доступно ~21.6 ГБ, из них ~7 ГБ остаётся на KV-кэш — при коротких запросах этого хватает на десятки параллельных последовательностей. Если поднять контекст `--max-model-len 131072`, KV-кэш на последовательность растёт, и параллелизм падает — это компромисс, а не бесплатный бонус.

Полный список аргументов — в CLI Reference (docs.vllm.ai/en/latest/cli/).

## Docker

Официальный образ `vllm/vllm-openai`:

```bash
docker run --gpus all \
  --ipc=host \
  -v ~/.cache/huggingface:/root/.cache/huggingface \
  --env "HF_TOKEN=$HF_TOKEN" \
  -p 8000:8000 \
  vllm/vllm-openai:latest \
  --model Qwen/Qwen3-0.6B
```

Детали, которые ловят новичков:

- `--ipc=host` обязателен — vLLM использует разделяемую память для тензоров; без неё контейнер падает по shared memory;
- кэш HuggingFace монтируется томом, иначе каждая пересборка перекачивает веса;
- тег `:latest` или `v<версия>` — смотрите страницу Docker в доках для GPU-специфичных образов (ROCm, XPU).

## Бенчмаркинг

Прежде чем верить цифрам из чатов — прогоните `vllm bench` (CLI из состава пакета): throughput и латентность на вашем железе, вашем промпте и вашем распределении длин:

```bash
vllm bench serve --model Qwen/Qwen2.5-1.5B-Instruct
```

Инструмент прогоняет нагрузку в стиле реальных клиентов и отдаёт метрики throughput, TTFT, TPOT. Для перебора конфигураций автоматизируйте серии запусков с разными `--max-model-len`, `--gpu-memory-utilization` и квантованием — выигрыш между «в лоб» и тюненной конфигурацией кратный.

## vLLM или Ollama

| Критерий | vLLM | Ollama |
| --- | --- | --- |
| Массовые параллельные запросы | Сильная сторона (continuous batching) | Ограниченно |
| OpenAI API | Совместим, drop-in | Совместим |
| Установка на ноут/мак | Тяжело (Linux, Metal — отдельно) | Одна команда |
| Кванты GGUF из коробки | Нет (свои форматы квантования) | Да |
| Production-набор (TP, prefix caching, наблюдаемость) | Есть | Минимальный |

Правило: один разработчик, локальные эксперименты — Ollama; любой сценарий «много запросов на одну модель» — vLLM. Они не конкуренты, а инструменты разных весовых категорий, и часто живут рядом: Ollama на ноутбуке, vLLM на сервере с GPU.

## Что запомнить

- vLLM = PagedAttention + continuous batching: высокая плотность запросов на один GPU.
- Установка: `uv pip install vllm --torch-backend=auto` + `vllm download-kernels`; нужен Linux и GPU.
- Сервер: `vllm serve <модель>` — OpenAI-совместимый API на порту 8000, авторизация через `--api-key`.
- Главные флаги: `--max-model-len`, `--gpu-memory-utilization`, `--quantization`; считайте память под веса + KV-кэш.
- Docker: образ `vllm/vllm-openai`, не забывайте `--ipc=host`.
- Меряйте сами: `vllm bench serve` на вашем железе.

## Полезные ссылки

- [Документация vLLM](https://docs.vllm.ai)
- [Quickstart](https://docs.vllm.ai/en/latest/getting_started/quickstart.html)
- [OpenAI-совместимый сервер](https://docs.vllm.ai/en/latest/serving/openai_compatible_server.html)
- [Деплой в Docker](https://docs.vllm.ai/en/latest/deployment/docker.html)
- [Репозиторий vLLM](https://github.com/vllm-project/vllm)
