---
slug: local-ai-docker-stack
title: Локальный ИИ-стек в Docker: Ollama + Open WebUI + n8n
description: Собираем рабочий docker-compose с Ollama, Open WebUI и n8n: GPU passthrough, сеть между контейнерами, обновление образов, бэкап томов и локальный мозг для автоматизаций, который не отправляет данные наружу.
category: local
type: гайд
difficulty: средний
readingTime: 10
featured: false
dateAdded: 2026-11-08
tags: docker, ollama, open webui, n8n, автоматизация
---

Отдельная утилита для каждой задачи — это беспорядок: Ollama поставил руками, веб-интерфейс — другой командой, автоматизации — вообще бог знает где. Docker Compose решает вопрос одним файлом: описали стек один раз — и он поднимается целиком, обновляется одной командой и переносится на другую машину копированием файла плюс бэкапа томов. Соберём стек «локальный ИИ-завод»: модели, чат-интерфейс и автоматизации, в котором ни один байт не уходит с вашей машины.

## Что собираем

- **Ollama** — движок моделей: скачивает LLM, держит их в volume, раздаёт API внутри docker-сети.
- **Open WebUI** — веб-интерфейс уровня ChatGPT для всех моделей Ollama: чаты, RAG по документам, мультипользовательность.
- **n8n** — открытый конструктор автоматизаций: вебхуки, расписания, интеграции — и всё это может пользоваться локальной моделью как «мозгом».

Все три знают друг друга по именам внутри одной docker-сети — `ollama`, `open-webui`, `n8n`.

## docker-compose.yml целиком

```yaml
services:
  ollama:
    image: ollama/ollama:latest
    container_name: ollama
    restart: unless-stopped
    volumes:
      - ollama:/root/.ollama
    # Блок для NVIDIA-карт: раскомментируйте после установки
    # nvidia-container-toolkit (см. раздел про GPU)
    # deploy:
    #   resources:
    #     reservations:
    #       devices:
    #         - driver: nvidia
    #           count: all
    #           capabilities: [gpu]

  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    container_name: open-webui
    restart: unless-stopped
    ports:
      - "3000:8080"
    environment:
      - OLLAMA_BASE_URL=http://ollama:11434
    volumes:
      - open-webui:/app/backend/data
    depends_on:
      - ollama

  n8n:
    image: docker.n8n.io/n8nio/n8n
    container_name: n8n
    restart: unless-stopped
    ports:
      - "5678:5678"
    environment:
      - N8N_SECURE_COOKIE=false
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      - ollama

volumes:
  ollama:
  open-webui:
  n8n_data:
```

Разбор ключевых решений:

- **`OLLAMA_BASE_URL=http://ollama:11434`** — магия docker-сетей: имя сервиса резолвится в адрес контейнера. Никаких IP-адресов.
- **Volume `ollama:/root/.ollama`** — модели живут в отдельном томе: контейнер можно сносить и обновлять, десятки гигабайт скачанных весов остаются.
- **`N8N_SECURE_COOKIE=false`** — n8n для локального доступа по http без прокси; для доступа из интернета так делать нельзя, там нужен reverse proxy с HTTPS.
- Порты наружу торчат только у интерфейсов: `3000` (Open WebUI) и `5678` (n8n). Ollama наружу не проброшена сознательно — она доступна только внутри docker-сети, это и есть приватный контур.

### Тонкая настройка Ollama в контейнере

Полезные переменные окружения для сервиса `ollama` (добавьте в `environment:`):

```yaml
    environment:
      - OLLAMA_KEEP_ALIVE=24h
      - OLLAMA_NUM_PARALLEL=2
```

- `OLLAMA_KEEP_ALIVE=24h` — держать модель в памяти сутками, а не выгружать через 5 минут простоя: без этого первый запрос после паузы медленный;
- `OLLAMA_NUM_PARALLEL` — сколько параллельных запросов обрабатывает одна модель; каждый параллельный слот резервирует свою память под контекст, на карте с 12 ГБ VRAM не задирайте.

### Порты: ещё осторожнее

Если стек доступен только с этой машины — привяжите порты к localhost явно: `127.0.0.1:3000:8080` вместо `3000:8080`. Тогда даже при случайном открытии сети интерфейсы не будут видны с других устройств. Вариант с `0.0.0.0` (или без адреса) — только когда вы сознательно открываете доступ в локальной сети.

## GPU passthrough для NVIDIA

Чтобы Ollama-контейнер видел видеокарту, нужен **NVIDIA Container Toolkit**. Репозиторий и инструкция по установке под ваш дистрибутив — на GitHub проекта NVIDIA/nvidia-container-toolkit. Для Ubuntu суть в трёх шагах: подключить репозиторий NVIDIA, установить пакет и сконфигурировать runtime:

```bash
sudo apt-get install -y nvidia-container-toolkit
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
```

Проверка, что карта видна из контейнеров:

```bash
docker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi
```

Если внутри контейнера видна ваша карта — раскомментируйте `deploy`-блок у сервиса `ollama` в compose-файле и переподнимите стек. Владельцам AMD и Mac проще: в Docker Desktop на Mac GPU-ускорение контейнеров недоступно — считайте на CPU или запускайте Ollama на хосте; для AMD пробуйте проброс `/dev/kfd` и `/dev/dri` (зависит от драйверов, проверьте совместимость вашей карты в документации Ollama).

## Запуск стека и первая модель

```bash
docker compose up -d
docker compose ps
```

Важно: модели теперь живут внутри контейнера Ollama, поэтому скачиваются через `exec`:

```bash
docker exec -it ollama ollama pull llama3.1:8b
```

Проверьте каждое звено:

- `http://localhost:3000` — Open WebUI: создайте аккаунт администратора, модель из списка ответит в чате;
- `http://localhost:5678` — n8n: создайте аккаунт владельца;
- изнутри сети контейнеров Ollama доступна по `http://ollama:11434` — именно этот адрес указывайте в n8n и Open WebUI.

Живая проверка того, что Ollama отвечает (список моделей в JSON):

```bash
docker exec ollama curl -s http://localhost:11434/api/tags
```

И пара слов про железо: стеку всё равно, где стоит — но размер модели подбирайте под машину. На 16 ГБ RAM без GPU берите модели 7–8B в Q4 и не выше; диск под том ollama закладывайте с запасом — каждая модель это 5–45 ГБ. Ориентиры по «какая модель на каком железе» — в нашем разборе про выбор GPU.

## Сценарий: автоматизация с локальным мозгом

Зачем это всё. Типичная цепочка, которую облачные сервисы делают за деньги и с утечкой данных, а этот стек — локально и бесплатно:

1. **Триггер** в n8n: вебхук (заявка с сайта), расписание (каждое утро) или событие почты.
2. **Локальная модель** обрабатывает данные триггера. Два способа подключения:
   - нода **HTTP Request** на `http://ollama:11434/api/generate` с JSON-телом — универсальный вариант, работает всегда;
   - AI-ноды n8n (Basic LLM Chain, AI Agent) с моделью **Ollama Chat Model** — в креденшле указываете базовый URL `http://ollama:11434`; так удобнее строить цепочки с агентами.
3. **Результат** идёт дальше по нодам: письмо, строка в таблице, сообщение в мессенджер.

Пример промпта для HTTP Request-ноды: заявка клиента приходит в вебхук, нода отправляет её в модель с инструкцией «Классифицируй обращение: баг, оплата, вопрос. Ответь одним словом», следующая нода раскладывает по веткам. Данные заявки при этом не покидают вашу машину — в этом весь смысл.

Ещё один сценарий, собирающийся за вечер — «утренняя сводка»: нода Schedule Trigger срабатывает в 8:00 → HTTP Request достаёт свежие статьи из RSS → нода с моделью делает саммари каждой в 3 предложения → Send Email отправляет вам письмо. Каждое звено — стандартная нода n8n, «мозг» — локальная модель. Через месяц таких сценариев накапливается на полноценного личного ассистента.

## Обновление образов

```bash
docker compose pull
docker compose up -d
```

Образы скачаются, контейнеры пересоздадутся на новых версиях. Данные в томах (модели, чаты, настройки, workflows n8n) не трогаются. Перед обновлением n8n загляните в его changelog (разделы документации на docs.n8n.io) — мажорные версии иногда требуют миграций.

## Бэкап томов

Имена томов получают префикс проекта — по умолчанию это имя папки с compose-файлом. Смотрите реальные имена так:

```bash
docker volume ls
```

Бэкап тома Ollama со всеми моделями:

```bash
docker run --rm -v local-ai_ollama:/data -v $(pwd):/backup alpine \
  tar czf /backup/ollama-backup.tar.gz -C /data .
```

Бэкап n8n (workflows и креденшлы):

```bash
docker run --rm -v local-ai_n8n_data:/data -v $(pwd):/backup alpine \
  tar czf /backup/n8n-backup.tar.gz -C /data .
```

Восстановление — в обратную сторону:

```bash
docker run --rm -v local-ai_ollama:/data -v $(pwd):/backup alpine \
  sh -c "rm -rf /data/* && tar xzf /backup/ollama-backup.tar.gz -C /data"
```

Архив `ollama-backup.tar.gz` будет размером со все ваши модели (десятки гигабайт) — для переноса на другую машину это нормально, для регулярного бэкапа важнее том `n8n_data` и `open-webui`: они маленькие и содержат всю вашу работу.

## Добавление Qdrant для будущего RAG

Когда захочется полноценного RAG с отдельной векторной базой — добавьте сервис в тот же файл:

```yaml
  qdrant:
    image: qdrant/qdrant:latest
    container_name: qdrant
    restart: unless-stopped
    ports:
      - "6333:6333"
    volumes:
      - qdrant_data:/qdrant/storage
```

И допишите `qdrant_data:` в секцию `volumes` внизу файла. Из n8n и ваших скриптов база будет доступна по `http://qdrant:6333` внутри сети (порт `6333` наружу проброшен для скриптов с хоста). Как собрать сам RAG-пайплайн — в материале «Приватный RAG: свои документы + локальная модель».

## Логи и частые ошибки

Первый инструмент диагностики — логи:

```bash
docker logs -f ollama        # видно загрузку моделей и размещение CPU/GPU
docker logs -f open-webui     # ошибки веб-интерфейса
docker logs -f n8n            # выполнение сценариев
```

Три классические проблемы старта:

- **Порт занят** (`port is already allocated`) — на машине уже что-то слушает 3000 или 5678. Меняйте левую часть маппинга: `3001:8080`.
- **Open WebUI не видит модели.** Проверьте `OLLAMA_BASE_URL` — изнутри docker-сети адрес именно `http://ollama:11434`, а не `localhost`. И убедитесь, что модель скачана: `docker exec -it ollama ollama list`.
- **После обновления n8n сценарии не работают.** Мажорные обновления меняют поведение нод; читайте changelog в документации перед `docker compose pull`.

## Что запомнить

- Один `docker-compose.yml` описывает весь стек: модели (Ollama), интерфейс (Open WebUI), автоматизации (n8n).
- Контейнеры видят друг друга по именам сервисов: `http://ollama:11434` — этот адрес используйте в n8n и Open WebUI.
- Модели скачиваются внутрь контейнера: `docker exec -it ollama ollama pull ...` и живут в volume, отдельно от контейнера.
- GPU для NVIDIA — через nvidia-container-toolkit плюс `deploy`-блок в compose.
- `docker compose pull && docker compose up -d` — обновление без потери данных; бэкапьте хотя бы `n8n_data` и `open-webui` — там ваша работа.

## Полезные ссылки

- [Ollama на GitHub](https://github.com/ollama/ollama)
- [Open WebUI на GitHub](https://github.com/open-webui/open-webui)
- [Документация n8n по установке в Docker](https://docs.n8n.io)
- [NVIDIA Container Toolkit на GitHub](https://github.com/NVIDIA/nvidia-container-toolkit)
- [Qdrant — векторная база данных](https://qdrant.tech)