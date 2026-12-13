import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { CATEGORIES, getCategory } from '@/lib/categories'
import { sortMaterials, type MaterialMeta } from '@/lib/material-types'
import { CATEGORY_ICONS } from './category-icons'
import { MaterialCard } from './material-card'

interface SectionsProps {
  materials: MaterialMeta[]
  activeCategory: string // 'all' | id
  onOpen?: (slug: string) => void
}

/** Секция одной категории: заголовок + сетка карточек */
export function CategorySection({
  categoryId,
  materials,
  onOpen,
}: {
  categoryId: string
  materials: MaterialMeta[]
  onOpen?: (slug: string) => void
}) {
  const cat = getCategory(categoryId)
  if (!cat) return null
  const Icon = CATEGORY_ICONS[cat.id]
  const items = sortMaterials(materials.filter((m) => m.category === cat.id))

  if (items.length === 0) return null

  return (
    <section className="scroll-mt-32" id={`cat-${cat.id}`} aria-label={cat.label}>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-lg border"
          style={{
            color: cat.color,
            borderColor: `${cat.color}44`,
            backgroundColor: `${cat.color}12`,
          }}
        >
          {Icon ? <Icon className="h-5 w-5" /> : null}
        </span>
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            <Link
              href={`/category/${cat.id}`}
              className="transition hover:text-emerald-400"
            >
              {cat.label}
            </Link>
          </h2>
          <p className="text-xs text-muted-foreground">{cat.tagline}</p>
        </div>
        <Link
          href={`/category/${cat.id}`}
          className="ml-auto rounded-full border px-2.5 py-1 font-mono text-xs transition hover:brightness-110"
          style={{
            color: cat.color,
            borderColor: `${cat.color}44`,
            backgroundColor: `${cat.color}12`,
          }}
        >
          {items.length} →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((m) => (
          <MaterialCard key={m.slug} material={m} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}

/** Главная страница: рекомендуемые + все разделы */
export function CatalogSections({
  materials,
  onOpen,
  activeCategory,
}: SectionsProps) {
  const featured = sortMaterials(materials.filter((m) => m.featured))

  if (activeCategory !== 'all') {
    return (
      <CategorySection
        categoryId={activeCategory}
        materials={materials}
        onOpen={onOpen}
      />
    )
  }

  return (
    <>
      {featured.length > 0 ? (
        <section aria-label="Рекомендуем" className="mb-12">
          <div className="mb-5 flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Рекомендуем начать с этих
            </h2>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-400">
              {featured.length}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((m) => (
              <MaterialCard key={m.slug} material={m} onOpen={onOpen} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="space-y-12">
        {CATEGORIES.map((cat) => (
          <CategorySection
            key={cat.id}
            categoryId={cat.id}
            materials={materials}
            onOpen={onOpen}
          />
        ))}
      </div>
    </>
  )
}
