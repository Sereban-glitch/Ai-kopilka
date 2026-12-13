---
slug: langgraph-code-review
title: AI-ревью Python-кода на LangGraph: Ruff + Bandit + LLM-верификатор
description: Собираем пайплайн код-ревью на LangGraph: git diff, быстрые находки Ruff, безопасность через Bandit и LLM-верификатор, который отбрасывает ложные срабатывания. Рабочий код на Python и объяснение, зачем здесь граф.
category: agents
type: гайд
difficulty: продвинутый
readingTime: 12
featured: true
dateAdded: 2026-11-18
tags: LangGraph, код-ревью, Ruff, Bandit, Python
---

Классическая боль автоматического ревью: линтер ругается на то, что не важно, security-сканер орёт на каждый `subprocess`, а LLM-ревьюер фантазирует. Рабочее решение — конвейер, где каждый инструмент делает свою работу, а LLM занимается только тем, в чём силён: отделяет реальные проблемы от шума по контексту. Соберём такой пайплайн на **LangGraph** (фреймворк для stateful-агентов от LangChain, репозиторий `langchain-ai/langgraph`): git diff → Ruff → Bandit → LLM-верификатор → отчёт.

## Архитектура

Поток данных:

1. **git diff** — берём изменённые Python-файлы (зачем ревьюить то, что не менялось?);
2. **Ruff** — молниеносный линтер (стиль, импорты, потенциальные баги);
3. **Bandit** — сканер безопасности Python;
4. **LLM-верификатор** — для каждой находки спрашиваем модель: это реальная проблема в данном контексте или ложное срабатывание;
5. **Отчёт** — Markdown со списком подтверждённых находок и отбраковкой с причинами.

Версии на ноябрь 2026: langgraph 1.2.24, ruff 0.17.6, bandit 1.9.4. Установка: `pip install -U langgraph ruff bandit openai`.

## Рабочий код

```python
"""AI-ревью Python-кода: Ruff + Bandit + LLM-верификатор на LangGraph."""

import json
import subprocess
from typing import TypedDict

from langgraph.graph import END, START, StateGraph
from openai import OpenAI

# Любой OpenAI-совместимый эндпоинт: OpenAI, OpenRouter, Ollama, vLLM.
llm = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=YOUR_API_KEY("os").environ["OPENROUTER_API_KEY"],
)

Finding = dict  # {"tool", "code", "file", "line", "text", "snippet"}


class ReviewState(TypedDict):
    files: list[str]
    findings: list[Finding]
    verified: list[Finding]
    rejected: list[Finding]
    report: str


def get_diff_files(state: ReviewState) -> dict:
    """Шаг 1: файлы, изменённые относительно HEAD."""
    out = subprocess.run(
        ["git", "diff", "--name-only", "--diff-filter=ACM", "HEAD"],
        capture_output=True, text=True, check=True,
    ).stdout
    files = [f for f in out.splitlines() if f.endswith(".py")]
    return {"files": files}


def run_ruff(state: ReviewState) -> dict:
    """Шаг 2: быстрые находки стиля и потенциальных багов."""
    if not state["files"]:
        return {"findings": []}
    out = subprocess.run(
        ["ruff", "check", "--output-format", "json", *state["files"]],
        capture_output=True, text=True,
    ).stdout
    findings = [
        {
            "tool": "ruff",
            "code": f["code"],
            "file": f["filename"],
            "line": f["location"]["row"],
            "text": f["message"],
            "snippet": "",
        }
        for f in json.loads(out or "[]")
    ]
    return {"findings": findings}


def run_bandit(state: ReviewState) -> dict:
    """Шаг 3: находки безопасности."""
    if not state["files"]:
        return {}
    out = subprocess.run(
        ["bandit", "-f", "json", "-q", *state["files"]],
        capture_output=True, text=True,
    ).stdout
    data = json.loads(out or "{}")
    findings = [
        {
            "tool": "bandit",
            "code": r["test_id"],
            "file": r["filename"],
            "line": r["line_number"],
            "text": f"{r['issue_text']} (severity: {r['issue_severity']})",
            "snippet": r.get("code", "").strip(),
        }
        for r in data.get("results", [])
    ]
    return {"findings": state["findings"] + findings}


def verify(state: ReviewState) -> dict:
    """Шаг 4: LLM подтверждает или отбрасывает каждую находку."""
    verified, rejected = [], []
    for f in state["findings"]:
        answer = llm.chat.completions.create(
            model="anthropic/claude-sonnet",
            temperature=0,
            messages=[
                {"role": "system", "content": (
                    "Ты ревьюер Python. Тебе дают находку статического анализа. "
                    "Реши: TRUE_PROBLEM (реальная проблема, требующая правки) "
                    "или FALSE_POSITIVE (шум в этом контексте). "
                    "Ответь строго JSON: {\"verdict\": \"...\", \"reason\": \"...\"}"
                )},
                {"role": "user", "content": json.dumps(f, ensure_ascii=False)},
            ],
        ).choices[0].message.content
        try:
            verdict = json.loads(answer)
        except json.JSONDecodeError:
            verdict = {"verdict": "TRUE_PROBLEM", "reason": "ответ не разобран"}
        (verified if verdict.get("verdict") == "TRUE_PROBLEM"
         else rejected).append({**f, "reason": verdict.get("reason", "")})
    return {"verified": verified, "rejected": rejected}


def make_report(state: ReviewState) -> dict:
    """Шаг 5: итоговый Markdown-отчёт."""
    lines = ["# Code review", ""]
    if state["verified"]:
        lines += ["## Требует внимания", ""]
        lines += [
            f"- **{f['tool']}:{f['code']}** `{f['file']}:{f['line']}` — "
            f"{f['text']} _({f['reason']})_"
            for f in state["verified"]
        ]
        lines.append("")
    if state["rejected"]:
        lines += [f"## Отброшено как шум: {len(state['rejected'])}", ""]
    lines.append(f"Проверено файлов: {len(state['files'])}. "
                 f"Находок от инструментов: {len(state['findings'])}, "
                 f"подтверждено LLM: {len(state['verified'])}.")
    return {"report": "\n".join(lines)}


def route_after_ruff(state: ReviewState) -> str:
    """Условное ребро: пустой diff — сразу к отчёту."""
    return "run_bandit" if state["files"] else "make_report"


builder = StateGraph(ReviewState)
builder.add_node("get_diff_files", get_diff_files)
builder.add_node("run_ruff", run_ruff)
builder.add_node("run_bandit", run_bandit)
builder.add_node("verify", verify)
builder.add_node("make_report", make_report)

builder.add_edge(START, "get_diff_files")
builder.add_conditional_edges("get_diff_files", route_after_ruff)
builder.add_edge("run_ruff", "run_bandit")
builder.add_edge("run_bandit", "verify")
builder.add_edge("verify", "make_report")
builder.add_edge("make_report", END)

graph = builder.compile()

if __name__ == "__main__":
    result = graph.invoke({"files": [], "findings": [],
                           "verified": [], "rejected": [], "report": ""})
    print(result["report"])
```

Запуск в папке репозитория с незакоммиченными правками: `python review.py`. Ruff и Bandit должны быть в PATH (или замените вызовы на `python -m ruff` / `python -m bandit`).

## Почему граф, а не простой скрипт

Скрипт из пяти функций подряд тоже сработал бы — один раз. Граф даёт то, что нужно продакшен-ревью:

- **Ветвления.** Пустой diff уходит сразу в отчёт; после Bandit можно ветвиться на «критичные находки → верифицировать с сильной моделью, стильные → не верифицировать вовсе». Условные рёбра (`add_conditional_edges`) описывают это декларативно, и граф можно нарисовать (`graph.get_graph().draw_mermaid()`).
- **Ретраи и устойчивость.** LLM-нода — сеть: таймауты и битые JSON случаются. В графе верификацию легко вынести в отдельную ноду с циклом `verify → verify` (ребро-петля при не разобранном ответе) и лимитом итераций. В линейном скрипте это растёт в лапшу из try/except.
- **Человек-в-цикле.** LangGraph из коробки поддерживает interrupt: после `verify` граф может остановиться, показать подтверждённые находки человеку и продолжить только после его решения — классический паттерн `interrupt()`/`Command(resume=...)`.
- **Состояние как тип.** `ReviewState` фиксирует контракт между нодами: что входит, что выходит. При росте пайплайна (новые инструменты, кэш, параллельные ноды Ruff/Bandit) схема не рассыпается.
- **Наблюдаемость.** Каждый прогон графа трейсится целиком (LangSmith или логи), видно, какая нода дала какие находки — при споре «почему ревьюер промолчал» это доказательство, а не гадание.

## Практические замечания

- **Экономика.** Ruff и Bandit бесплатны и работают за миллисекунды; LLM вызывается только на находки. Типичный PR: 30 находок статанализа, из них LLM подтверждает 5–10 — счёт за ревью копеечный по меркам «LLM читает весь diff».
- **Промпт верификатора.** `temperature=0` и жёсткий формат ответа — основа стабильности; ветка `except json.JSONDecodeError` гарантирует, что битый ответ не уронит пайплайн.
- **Модель по вкусу.** Код использует OpenAI-совместимый клиент: OpenRouter, Ollama или корпоративный прокси меняются парой строк. Для серьёзного ревью — сильная модель; для отбраковки стилевых мелочей хватит и дешёвой.
- **Расширение.** Естественные следующие ноды: прогон тестов на изменённых файлах, сверка с правилами команды из `CLAUDE.md`, авто-комментарий в PR через GitHub API.

## Что запомнить

- Конвейер: diff → Ruff → Bandit → LLM-верификатор → отчёт; каждый инструмент в своей роли.
- LangGraph 1.x: `StateGraph`, `add_node`, `add_conditional_edges`, `compile`, `invoke` — весь пайплайн в ~120 строк.
- Граф даёт ветвления, ретраи, человек-в-цикле и трейсинг — то, во что превращается скрипт при взрослении.
- LLM здесь не ревьюер, а фильтр ложных срабатываний — узкая задача, в которой модели сильны и дёшевы.

## Полезные ссылки

- [Репозиторий langchain-ai/langgraph на GitHub](https://github.com/langchain-ai/langgraph)
- [Документация LangGraph](https://docs.langchain.com/oss/python/langgraph/overview)
- [Ruff — официальный сайт](https://docs.astral.sh/ruff)
- [Bandit на GitHub](https://github.com/PyCQA/bandit)
- [PyPI: пакет langgraph](https://pypi.org/project/langgraph/)
