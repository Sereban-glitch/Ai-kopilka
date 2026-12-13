import Link from 'next/link'
import { Clock, FileText, Star } from 'lucide-react'
import { getCategory, DIFFICULTY_META, type Difficulty } from '@/lib/categories'
import { formatNumber, type MaterialMeta } from '@/lib/material-types'

interface MaterialCardProps {
  material: MaterialMeta
  onOpen?: (slug: string) => void
}

export function MaterialCard({ material }: MaterialCardProps) {
  const cat = getCategory(material.category)
  const diff = DIFFICULTY_META[material.difficulty as Difficulty]

  return (
    <Link
      href={`/material/${material.slug}`}
      className={`group flex h-full flex-col rounded-xl border bg-card p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-950/20 ${
        material.featured
          ? 'border-emerald-500/30 hover:border-emerald-500/60'
          : 'border-border/80 hover:border-emerald-500/40'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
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
            {cat.short}
          </span>
        ) : null}
        <span className="rounded-full border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {material.type}
        </span>
        {diff ? (
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${diff.className}`}
          >
            {diff.label}
          </span>
        ) : null}
        {material.featured ? (
          <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
            <Star className="h-3 w-3 fill-emerald-400" />
            топ
          </span>
        ) : null}
      </div>

      <h3 className="mb-2 text-[15px] font-semibold leading-snug tracking-tight text-foreground transition group-hover:text-emerald-400">
        {material.title}
      </h3>

      <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {material.description}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/60 pt-3 font-mono text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {material.readingTime} мин
        </span>
        <span className="inline-flex items-center gap-1">
          <FileText className="h-3 w-3" />
          {formatNumber(material.wordCount)} слов
        </span>
        <span className="ml-auto truncate text-[10px] text-muted-foreground/70">
          {material.tags.slice(0, 2).join(' · ')}
        </span>
      </div>
    </Link>
  )
}
