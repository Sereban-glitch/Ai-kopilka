import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { db } from '@/lib/db'
import { CATEGORIES, getCategory } from '@/lib/categories'
import { parseTags, plural, sortMaterials } from '@/lib/material-types'
import { SITE_NAME, SITE_URL } from '@/lib/seo'
import { Header } from '@/components/catalog/header'
import { Footer } from '@/components/catalog/footer'
import { CATEGORY_ICONS } from '@/components/catalog/category-icons'
import { MaterialCard } from '@/components/catalog/material-card'

export const dynamic = 'force-static'

export async function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const cat = getCategory(slug)
  if (!cat) return { title: `Раздел не найден — ${SITE_NAME}` }

  return {
    title: `${cat.label} — ${SITE_NAME}`,
    description: `${cat.tagline}. Бесплатные практические материалы с примерами и первоисточниками.`,
    alternates: { canonical: `/category/${cat.id}` },
    openGraph: {
      title: `${cat.label} — ${SITE_NAME}`,
      description: cat.tagline,
      url: `${SITE_URL}/category/${cat.id}`,
      type: 'website',
      images: ['/og-default.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cat.label} — ${SITE_NAME}`,
      description: cat.tagline,
      images: ['/og-default.png'],
    },
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const cat = getCategory(slug)
  if (!cat) notFound()

  const rows = await db.material.findMany({
    where: { category: cat.id },
    select: {
      slug: true,
      title: true,
      description: true,
      category: true,
      type: true,
      difficulty: true,
      readingTime: true,
      wordCount: true,
      featured: true,
      dateAdded: true,
      tags: true,
    },
  })

  const items = sortMaterials(
    rows.map((r) => ({ ...r, tags: parseTags(r.tags) }))
  )
  const Icon = CATEGORY_ICONS[cat.id]

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Весь каталог
            </Link>
          </div>

          <header className="mb-8 flex flex-wrap items-center gap-4">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-xl border"
              style={{
                color: cat.color,
                borderColor: `${cat.color}44`,
                backgroundColor: `${cat.color}12`,
              }}
            >
              {Icon ? <Icon className="h-6 w-6" /> : null}
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {cat.label}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {cat.tagline}
              </p>
            </div>
            <span
              className="ml-auto rounded-full border px-3 py-1 font-mono text-xs"
              style={{
                color: cat.color,
                borderColor: `${cat.color}44`,
                backgroundColor: `${cat.color}12`,
              }}
            >
              {items.length}{' '}
              {plural(items.length, ['материал', 'материала', 'материалов'])}
            </span>
          </header>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((m) => (
              <MaterialCard key={m.slug} material={m} />
            ))}
          </div>

          <nav
            aria-label="Другие разделы"
            className="mt-12 border-t border-border/60 pt-8"
          >
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Другие разделы
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.filter((c) => c.id !== cat.id).map((c) => (
                <Link
                  key={c.id}
                  href={`/category/${c.id}`}
                  className="rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
                >
                  {c.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </main>

      <Footer />
    </div>
  )
}
