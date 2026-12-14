'use client'

import { useMemo } from 'react'
import { formatDateRu } from '@/lib/material-types'
import { getCategory } from '@/lib/categories'
import type { MaterialMeta } from '@/lib/material-types'

interface FreshMaterialsProps {
  materials: MaterialMeta[]
}

/**
 * «Свежее в копилке» — шесть последних материалов на главной.
 * Внутренние ссылки на новое + сигнал свежести каталога.
 */
export function FreshMaterials({ materials }: FreshMaterialsProps) {
  const fresh = useMemo(
    () =>
      [...materials]
        .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || a.slug.localeCompare(b.slug))
        .slice(0, 6),
    [materials]
  )

  if (fresh.length === 0) return null
  const lastDate = fresh[0]?.dateAdded

  return (
    <section
      aria-label="Свежее в копилке"
      className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
    >
      <div className="rounded-xl border border-border/70 bg-card/40">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 px-4 py-3">
          <h2 className="font-mono text-xs uppercase tracking-widest text-emerald-500">
            Свежее в копилке
          </h2>
          {lastDate ? (
            <p className="font-mono text-[11px] text-muted-foreground">
              последнее пополнение — {formatDateRu(lastDate)}
            </p>
          ) : null}
        </div>
        <ul className="grid gap-px bg-border/40 sm:grid-cols-2 lg:grid-cols-3">
          {fresh.map((m) => {
            const cat = getCategory(m.category)
            return (
              <li key={m.slug} className="bg-background/5">
                <a
                  href={`/material/${m.slug}`}
                  className="group flex h-full w-full flex-col items-start gap-1.5 px-4 py-3 text-left transition hover:bg-emerald-500/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-500"
                  aria-label={`Открыть материал: ${m.title}`}
                >
                  <span className="text-sm font-medium leading-snug text-foreground transition group-hover:text-emerald-400">
                    {m.title}
                  </span>
                  <span className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
                    <span
                      style={{ color: cat?.color }}
                      className="uppercase tracking-wider"
                    >
                      {cat?.short ?? m.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateRu(m.dateAdded)}</span>
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
