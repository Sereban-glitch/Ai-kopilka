import { db } from '@/lib/db'
import { CatalogApp } from '@/components/catalog/catalog-app'
import { parseTags } from '@/lib/material-types'
import { buildWebsiteJsonLd } from '@/lib/seo'

// В статической сборке (BUILD_MODE=static) страница пререндерится на билде,
// в обычной — отдаётся динамически
export const dynamic = 'force-static'

export default async function Home() {
  const rows = await db.material.findMany({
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

  const materials = rows.map((r) => ({
    ...r,
    tags: parseTags(r.tags),
  }))

  const totalWords = materials.reduce((a, m) => a + m.wordCount, 0)
  const websiteJsonLd = buildWebsiteJsonLd(materials.length, totalWords)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <CatalogApp materials={materials} />
    </>
  )
}
