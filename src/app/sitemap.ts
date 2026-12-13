import type { MetadataRoute } from 'next'
import { MATERIAL_SLUGS } from '@/data/material-slugs.generated'
import { CATEGORIES } from '@/lib/categories'

// Статическая сборка (output: export) требует явного force-static
export const dynamic = 'force-static'

const BASE = 'https://aikopilka.pp.ua'

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${BASE}/about`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${BASE}/contacts`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${BASE}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: `${BASE}/category/${c.id}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const materialPages: MetadataRoute.Sitemap = MATERIAL_SLUGS.map((m) => ({
    url: `${BASE}/material/${m.slug}`,
    lastModified: new Date(m.dateAdded),
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  return [...staticPages, ...categoryPages, ...materialPages]
}
