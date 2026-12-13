import Link from 'next/link'
import { SearchX, Clock } from 'lucide-react'
import { getCategory, DIFFICULTY_META, type Difficulty } from '@/lib/categories'
import { plural, type SearchResultItem } from '@/lib/material-types'

interface SearchResultsProps {
  query: string
  items: SearchResultItem[]
  total: number
  onOpen?: (slug: string) => void
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Подсветка найденных слов в сниппете */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const pattern = new RegExp(
    `(${terms.map(escapeRegExp).join('|')})`,
    'gi'
  )
  const parts = text.split(pattern)
  const lowerTerms = new Set(terms.map((t) => t.toLowerCase()))
  return (
    <>
      {parts.map((part, i) =>
        lowerTerms.has(part.toLowerCase()) ? (
          <mark key={i}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

export function SearchResults({ query, items, total }: SearchResultsProps) {
  return (
    <section aria-label="Результаты поиска" className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <p className="mb-6 font-mono text-xs text-muted-foreground">
        <span className="text-emerald-400">$</span> find "{query}" —{' '}
        {total > 0 ? (
          <>
            найдено {total}{' '}
            {plural(total, ['материал', 'материала', 'материалов'])}
            {total > items.length ? `, показаны первые ${items.length}` : ''}
          </>
        ) : (
          'ничего не найдено'
        )}
      </p>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <SearchX className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">
            По запросу «{query}» ничего не нашлось.
          </p>
          <p className="font-mono text-xs text-muted-foreground/70">
            попробуйте: ollama · claude · промокод · токены · gpt-oss
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const cat = getCategory(item.category)
            const diff = DIFFICULTY_META[item.difficulty as Difficulty]
            return (
              <li key={item.slug}>
                <Link
                  href={`/material/${item.slug}`}
                  className="group block w-full rounded-xl border border-border/80 bg-card p-4 text-left transition hover:border-emerald-500/40 hover:bg-card/80 sm:p-5"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {cat ? (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                        style={{
                          color: cat.color,
                          borderColor: `${cat.color}44`,
                          backgroundColor: `${cat.color}12`,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.label}
                      </span>
                    ) : null}
                    <span className="rounded-full border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {item.type}
                    </span>
                    {diff ? (
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${diff.className}`}
                      >
                        {diff.label}
                      </span>
                    ) : null}
                    <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {item.readingTime} мин
                    </span>
                  </div>
                  <h3 className="mb-1.5 font-semibold leading-snug tracking-tight text-foreground transition group-hover:text-emerald-400">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    <Highlight text={item.snippet} terms={item.terms} />
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
