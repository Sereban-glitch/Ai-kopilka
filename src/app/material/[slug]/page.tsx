import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarDays, Clock, FileText } from 'lucide-react'
import { db } from '@/lib/db'
import { getCategory, DIFFICULTY_META, type Difficulty } from '@/lib/categories'
import {
  formatDateRu,
  formatNumber,
  parseTags,
  sortMaterials,
  type MaterialFull,
} from '@/lib/material-types'
import { buildArticleJsonLd, SITE_NAME, SITE_URL } from '@/lib/seo'
import { Header } from '@/components/catalog/header'
import { Footer } from '@/components/catalog/footer'
import { Markdown } from '@/components/catalog/markdown'
import { MaterialCard } from '@/components/catalog/material-card'
import { ArticleActions } from '@/components/catalog/article-actions'
import { Toc } from '@/components/catalog/toc'
import { FeedbackBlock } from '@/components/catalog/feedback-block'

export const dynamic = 'force-static'

export async function generateStaticParams() {
  const rows = await db.material.findMany({ select: { slug: true } })
  return rows.map((r) => ({ slug: r.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const row = await db.material.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      description: true,
      tags: true,
      dateAdded: true,
      category: true,
    },
  })
  if (!row) {
    return { title: `Материал не найден — ${SITE_NAME}` }
  }

  const tags = parseTags(row.tags)
  const ogImage = `/og/${row.slug}.png`
  const canonicalUrl = `${SITE_URL}/material/${row.slug}`

  return {
    title: `${row.title} — ${SITE_NAME}`,
    description: row.description,
    keywords: tags,
    alternates: { canonical: `/material/${row.slug}` },
    openGraph: {
      type: 'article',
      title: row.title,
      description: row.description,
      url: canonicalUrl,
      publishedTime: row.dateAdded,
      siteName: SITE_NAME,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: row.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: row.title,
      description: row.description,
      images: [ogImage],
    },
  }
}

export default async function MaterialPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const rows = await db.material.findMany()
  const row = rows.find((r) => r.slug === slug)
  if (!row) notFound()

  const material: MaterialFull = {
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    type: row.type,
    difficulty: row.difficulty,
    readingTime: row.readingTime,
    wordCount: row.wordCount,
    featured: row.featured,
    dateAdded: row.dateAdded,
    tags: parseTags(row.tags),
    content: row.content,
  }

  const cat = getCategory(material.category)
  const diff = DIFFICULTY_META[material.difficulty as Difficulty]
  const tagSet = new Set(material.tags.map((t) => t.toLowerCase()))

  // Подбор похожих статей: приоритет по пересечению тегов, затем та же категория
  const allMetas = rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    description: r.description,
    category: r.category,
    type: r.type,
    difficulty: r.difficulty,
    readingTime: r.readingTime,
    wordCount: r.wordCount,
    featured: r.featured,
    dateAdded: r.dateAdded,
    tags: parseTags(r.tags),
  }))

  const scoredRelated = allMetas
    .filter((m) => m.slug !== material.slug)
    .map((m) => {
      const sharedTags = m.tags.filter((t) =>
        tagSet.has(t.toLowerCase())
      ).length
      const sameCategory = m.category === material.category ? 1 : 0
      return {
        m,
        score: sharedTags * 3 + sameCategory * 2 + (m.featured ? 1 : 0),
      }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) =>
      b.score !== a.score
        ? b.score - a.score
        : sortMaterials([a.m, b.m])[0].slug === a.m.slug
          ? -1
          : 1
    )
    .slice(0, 3)
    .map((x) => x.m)

  const jsonLd = buildArticleJsonLd(material, cat?.label ?? material.category)

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Header />

      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
          <ArticleActions
            slug={material.slug}
            categorySlug={material.category}
            categoryLabel={cat?.label ?? material.category}
          />

          <header className="mb-6">
            <nav
              aria-label="Хлебные крошки"
              className="mb-3 font-mono text-xs text-muted-foreground"
            >
              <Link href="/" className="transition hover:text-emerald-400">
                каталог
              </Link>{' '}
              <span className="text-muted-foreground/50">/</span>{' '}
              {cat ? (
                <Link
                  href={`/category/${cat.id}`}
                  style={{ color: cat.color }}
                  className="underline-offset-4 hover:underline"
                >
                  {cat.label}
                </Link>
              ) : (
                <span>материал</span>
              )}
            </nav>

            <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              {material.title}
            </h1>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              {material.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span className="rounded-full border border-border bg-secondary px-2.5 py-1 uppercase tracking-wider">
                {material.type}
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
                {material.readingTime} мин
              </span>
              <span className="inline-flex items-center gap-1.5 px-1">
                <FileText className="h-3 w-3" />
                {formatNumber(material.wordCount)} слов
              </span>
              <span className="inline-flex items-center gap-1.5 px-1">
                <CalendarDays className="h-3 w-3" />
                {formatDateRu(material.dateAdded)}
              </span>
            </div>

            {material.tags.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Теги">
                {material.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded border border-border/60 bg-card/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                  >
                    #{tag}
                  </li>
                ))}
              </ul>
            ) : null}
          </header>

          <div className="mb-8 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 font-mono text-xs leading-relaxed">
            <span className="text-emerald-400">access:</span> полный текст
            открыт · <span className="text-emerald-400">цена:</span> 0 ₽ ·{' '}
            <span className="text-emerald-400">размытие:</span> отсутствует
          </div>

          <Toc content={material.content} />

          <Markdown content={material.content} />

          <p className="mt-10 rounded-lg border border-border/70 bg-card px-4 py-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
            материал основан на открытых источниках и официальной документации ·
            обновлено {formatDateRu(material.dateAdded)} · распространяется по CC
            BY 4.0
          </p>

          <FeedbackBlock slug={material.slug} />

          {scoredRelated.length > 0 ? (
            <section aria-label="Читайте также" className="mt-12">
              <h2 className="mb-4 text-lg font-semibold tracking-tight text-foreground">
                Читайте также
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {scoredRelated.map((m) => (
                  <MaterialCard key={m.slug} material={m} />
                ))}
              </div>
            </section>
          ) : null}
        </article>
      </main>

      <Footer />
    </div>
  )
}
