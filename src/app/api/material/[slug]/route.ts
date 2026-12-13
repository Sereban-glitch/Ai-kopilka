import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  const material = await db.material.findUnique({
    where: { slug },
  })

  if (!material) {
    return NextResponse.json(
      { error: 'Материал не найден' },
      { status: 404 }
    )
  }

  return NextResponse.json({
    slug: material.slug,
    title: material.title,
    description: material.description,
    category: material.category,
    type: material.type,
    difficulty: material.difficulty,
    readingTime: material.readingTime,
    wordCount: material.wordCount,
    featured: material.featured,
    dateAdded: material.dateAdded,
    tags: JSON.parse(material.tags) as string[],
    content: material.content,
  })
}
