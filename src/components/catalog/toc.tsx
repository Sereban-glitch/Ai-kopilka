import { buildHeadingAnchors } from '@/lib/heading-anchors'

/**
 * Оглавление материала: ссылки-якоря на все разделы ## и ###.
 * Рендерится на сервере (обычные <a>), работает без JavaScript.
 */
export function Toc({ content }: { content: string }) {
  // отображаем первые 60 пунктов; id при этом есть у всех заголовков статьи
  const items = buildHeadingAnchors(content).slice(0, 60)
  if (items.length < 4) return null // короткий материал — без оглавления

  return (
    <nav
      aria-label="Оглавление материала"
      className="mb-8 rounded-lg border border-border/70 bg-card/50 px-4 py-3"
    >
      <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        содержание
      </p>
      <ul className="space-y-1 text-sm">
        {items.map((h) => (
          <li
            key={h.id}
            className={h.level === 3 ? 'pl-5' : undefined}
          >
            <a
              href={`#${h.id}`}
              className="text-muted-foreground transition hover:text-emerald-400"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
