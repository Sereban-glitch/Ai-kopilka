'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Link2 } from 'lucide-react'

interface ArticleActionsProps {
  slug: string
  categorySlug: string
  categoryLabel: string
}

/** Панель навигации и шаринга для отдельной страницы материала */
export function ArticleActions({
  slug,
  categorySlug,
  categoryLabel,
}: ArticleActionsProps) {
  const [copied, setCopied] = useState(false)

  function copyCanonicalLink() {
    const url = `${window.location.origin}/material/${encodeURIComponent(slug)}`
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        // буфер недоступен
      })
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        В каталог
      </Link>
      <Link
        href={`/category/${categorySlug}`}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
      >
        {categoryLabel}
      </Link>
      <button
        type="button"
        onClick={copyCanonicalLink}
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
  )
}
