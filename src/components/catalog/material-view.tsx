'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Clock, FileText, CalendarDays, Link2, Check } from 'lucide-react'
import { getCategory, DIFFICULTY_META, type Difficulty } from '@/lib/categories'
import { STATIC_MODE, staticMaterial } from '@/lib/static-catalog'
import {
  formatDateRu,
  formatNumber,
  sortMaterials,
  type MaterialFull,
  type MaterialMeta,
} from '@/lib/material-types'
import { Markdown } from './markdown'
import { MaterialCard } from './material-card'

interface MaterialViewProps {
  slug: string
  materials: MaterialMeta[]
  onBack: () => void
  onOpen: (slug: string) => void
}

export function MaterialView({
  slug,
  materials,
  onBack,
  onOpen,
}: MaterialViewProps) {
  const [data, setData] = useState<MaterialFull | null>(null)
  const [error, setError] = useState(false)
  const [copied, setCopied] = useState(false)

  function copyLink() {
    const url = `${window.location.origin}/material/${encodeURIComponent(slug)}`
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        // буфер недоступен (http/старый браузер) — тихо игнорируем
      })
  }

  useEffect(() => {
    let cancelled = false
    // Статическая сборка: материал из локального JSON вместо API
    if (STATIC_MODE) {
      staticMaterial(slug).then((j) => {
        if (cancelled) return
        if (j) setData(j)
        else setError(true)
      })
      return () => {
        cancelled = true
      }
    }
    fetch(`/api/material/${slug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not_found'))))
      .then((j: MaterialFull) => {
        if (!cancelled) setData(j)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  const meta = materials.find((m) => m.slug === slug)
  const cat = getCategory(meta?.category ?? '')
  const diff = DIFFICULTY_META[(meta?.difficulty ?? '') as Difficulty]

  const related = useMemo(() => {
    if (!meta) return []
    return sortMaterials(
      materials.filter((m) => m.category === meta.category && m.slug !== meta.slug)
    ).slice(0, 3)
  }, [meta, materials])

  return (
    <main className="flex-1">
      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад к каталогу
          </button>
          <button
            onClick={copyLink}
            title={`Прямая ссылка: /material/${slug}`}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Скопировано</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                Ссылка
              </>
            )}
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-8 text-center">
            <p className="font-medium text-foreground">
              Не удалось загрузить материал
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Проверьте подключение и попробуйте ещё раз.
            </p>
          </div>
        ) : (
          <>
            {/* Шапка материала */}
            <header className="mb-6">
              <p className="mb-3 font-mono text-xs text-muted-foreground">
                каталог{' '}
                <span className="text-muted-foreground/50">/</span>{' '}
                {cat ? (
                  <span style={{ color: cat.color }}>{cat.label}</span>
                ) : (
                  'материал'
                )}
              </p>
              <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
                {meta?.title}
              </h1>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {meta?.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                <span className="rounded-full border border-border bg-secondary px-2.5 py-1 uppercase tracking-wider">
                  {meta?.type}
                </span>
                {diff ? (
                  <span
                    className={`rounded-full border px-2.5 py-1 uppercase tracking-wider ${diff.className}`}
                  >
                    {diff.label}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 px-1">
                  <Clock className="h-3 w-3" />
                  {meta?.readingTime} мин
                </span>
                <span className="inline-flex items-center gap-1.5 px-1">
                  <FileText className="h-3 w-3" />
                  {meta ? formatNumber(meta.wordCount) : 0} слов
                </span>
                {meta ? (
                  <span className="inline-flex items-center gap-1.5 px-1">
                    <CalendarDays className="h-3 w-3" />
                    {formatDateRu(meta.dateAdded)}
                  </span>
                ) : null}
              </div>
            </header>

            {/* Плашка «всё открыто» */}
            <div className="mb-8 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 font-mono text-xs leading-relaxed">
              <span className="text-emerald-400">access:</span> полный текст
              открыт ·{' '}
              <span className="text-emerald-400">цена:</span> 0 ₽ ·{' '}
              <span className="text-emerald-400">размытие:</span> отсутствует
            </div>

            {data ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <Markdown content={data.content} />

                <p className="mt-10 rounded-lg border border-border/70 bg-card px-4 py-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
                  материал основан на открытых источниках и официальной
                  документации · обновлено{' '}
                  {data ? formatDateRu(data.dateAdded) : ''} · распространяется
                  по CC BY 4.0
                </p>
              </motion.div>
            ) : (
              <div className="space-y-4" aria-label="Загрузка материала">
                <div className="h-6 w-2/3 animate-pulse rounded bg-secondary" />
                <div className="h-4 w-full animate-pulse rounded bg-secondary" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-secondary" />
                <div className="h-4 w-4/6 animate-pulse rounded bg-secondary" />
                <div className="h-32 w-full animate-pulse rounded-lg bg-secondary" />
                <div className="h-4 w-full animate-pulse rounded bg-secondary" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-secondary" />
              </div>
            )}

            {/* Похожие материалы */}
            {related.length > 0 ? (
              <section aria-label="Похожие материалы" className="mt-12">
                <h2 className="mb-4 text-lg font-semibold tracking-tight text-foreground">
                  Ещё из раздела «{cat?.label}»
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((m) => (
                    <MaterialCard key={m.slug} material={m} onOpen={onOpen} />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </article>
    </main>
  )
}
