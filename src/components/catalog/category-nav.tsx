'use client'

import { CATEGORIES } from '@/lib/categories'
import { CATEGORY_ICONS } from './category-icons'
import { plural } from '@/lib/material-types'

interface CategoryNavProps {
  active: string // 'all' | CategoryId
  onSelect: (id: 'all' | string) => void
  counts: Record<string, number>
  total: number
}

export function CategoryNav({
  active,
  onSelect,
  counts,
  total,
}: CategoryNavProps) {
  const items: { id: 'all' | string; label: string; count: number }[] = [
    { id: 'all', label: 'Все', count: total },
    ...CATEGORIES.map((c) => ({
      id: c.id,
      label: c.short,
      count: counts[c.id] ?? 0,
    })),
  ]

  return (
    <nav
      aria-label="Разделы каталога"
      className="sticky top-[61px] z-40 border-b border-border/60 bg-background/90 backdrop-blur-md"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          className="flex gap-1.5 overflow-x-auto py-2.5"
          style={{ scrollbarWidth: 'none' }}
          role="tablist"
        >
          {items.map((item) => {
            const cat = CATEGORIES.find((c) => c.id === item.id)
            const Icon = cat ? CATEGORY_ICONS[cat.id] : null
            const isActive = active === item.id
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(item.id)}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono text-xs transition ${
                  isActive
                    ? 'border-transparent text-zinc-950'
                    : 'border-border bg-card text-muted-foreground hover:border-emerald-500/40 hover:text-foreground'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: cat ? cat.color : '#34d399',
                        color: '#0a0a0b',
                      }
                    : undefined
                }
              >
                {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                {item.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    isActive
                      ? 'bg-black/15 text-zinc-950'
                      : 'bg-border/60 text-muted-foreground'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <p className="sr-only">
        {total} {plural(total, ['материал', 'материала', 'материалов'])} в{' '}
        {CATEGORIES.length} разделах
      </p>
    </nav>
  )
}
