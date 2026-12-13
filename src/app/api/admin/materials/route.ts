// Админка: список всех материалов (GET) и создание нового (POST).
// После каждой мутации индекс SQLite полностью пересобирается из файлов.

import { NextRequest, NextResponse } from 'next/server'
import { isAuthedRequest, unauthorized } from '@/lib/admin-auth'
import {
  readAllMaterials,
  writeMaterialFile,
  findMaterialFile,
  rebuildFromFiles,
} from '@/lib/content-pipeline'
import { toParsedMaterial, validateInput } from '@/lib/admin-input'

export async function GET(request: NextRequest) {
  if (!isAuthedRequest(request)) return unauthorized()

  const { materials, errors, warnings } = readAllMaterials()
  return NextResponse.json({
    materials: materials
      .map((m) => ({
        slug: m.slug,
        title: m.title,
        description: m.description,
        category: m.category,
        type: m.type,
        difficulty: m.difficulty,
        readingTime: m.readingTime,
        featured: m.featured,
        dateAdded: m.dateAdded,
        tags: m.tags,
        content: m.content,
        wordCount: m.wordCount,
        file: m.file.split('/').slice(-2).join('/'),
      }))
      .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)),
    errors,
    warningsCount: warnings.length,
  })
}

export async function POST(request: NextRequest) {
  if (!isAuthedRequest(request)) return unauthorized()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON' }, { status: 400 })
  }

  const m = toParsedMaterial(body as Record<string, unknown>)
  const errors = validateInput(m)
  if (errors.length > 0) {
    return NextResponse.json({ error: 'Ошибки валидации', errors }, { status: 400 })
  }

  if (findMaterialFile(m.slug)) {
    return NextResponse.json(
      { error: `Материал со slug '${m.slug}' уже существует` },
      { status: 409 }
    )
  }

  try {
    writeMaterialFile(m)
    const { count, warnings } = await rebuildFromFiles()
    return NextResponse.json({
      ok: true,
      slug: m.slug,
      count,
      warnings,
      file: `${m.category}/${m.slug}.md`,
    })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    )
  }
}
