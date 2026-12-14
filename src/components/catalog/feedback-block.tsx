import { GITHUB_REPO_URL, SITE_URL } from '@/lib/seo'

/**
 * Петля обратной связи под каждым материалом:
 * ошибки и предложения идут в GitHub Issues по готовым шаблонам,
 * ссылка на материал подставляется автоматически.
 */
export function FeedbackBlock({ slug }: { slug: string }) {
  const materialUrl = `${SITE_URL}/material/${slug}`

  const bugUrl = `${GITHUB_REPO_URL}/issues/new?template=bug.md&title=${encodeURIComponent(
    `Ошибка в материале: ${slug}`
  )}&body=${encodeURIComponent(
    `Материал: ${materialUrl}\n\nЧто неверно (факт, команда, ссылка, цена):\n`
  )}`

  const suggestUrl = `${GITHUB_REPO_URL}/issues/new?template=suggest.md&title=${encodeURIComponent(
    'Предложить материал в копилку'
  )}&body=${encodeURIComponent(
    `Что за инструмент/тема:\n\nПочему это полезно (кому, для какой задачи):\n\nСсылка на первоисточник:\n`
  )}`

  return (
    <aside
      aria-label="Обратная связь"
      className="mt-8 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-4 py-4"
    >
      <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
        Заметили ошибку, устаревшую цену или полезный инструмент, которого здесь нет?
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <a
          href={bugUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
        >
          Сообщить на GitHub
        </a>
        <a
          href={suggestUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
        >
          Предложить материал на GitHub
        </a>
        <a
          href="/contacts"
          className="inline-flex items-center rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
        >
          Написать редакции
        </a>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Для обращения на GitHub нужен аккаунт. Обращения публичны: не указывайте личные данные.</p>
    </aside>
  )
}
