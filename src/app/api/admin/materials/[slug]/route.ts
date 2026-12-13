// Админка: обновление (PUT) и удаление (DELETE) материала по slug.
// Файлы — источник правды: правим .md, затем пересобираем индекс.

import { NextRequest, NextResponse } from 'next/server'
import { isAuthedRequest, unauthorized } from '@/lib/admin-auth'
import {
  findMaterialFile,
  writeMaterialFile,
  deleteMaterialFile,
  rebuildFromFiles,
} from '@/lib/content-pipeline'
import { toParsedMaterial, validateInput } from '@/lib/admin-input'
import { unlinkSync } from 'fs'

async function resolveSlug(params: Promise<{ slug: string }>) {
  const { slug } = await params
  return decodeURIComponent(slug)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isAuthedRequest(request)) return unauthorized()

  const oldSlug = await resolveSlug(params)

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

  const oldPath = findMaterialFile(oldSlug)
  if (!oldPath) {
    return NextResponse.json(
      { error: `Материал '${oldSlug}' не найден в файлах` },
      { status: 404 }
    )
  }

  // slug или категория изменились -> старый файл надо убрать
  const newPath = `${m.category}/${m.slug}.md`
  const oldRel = oldPath.split('/').slice(-2).join('/')
  if (oldRel !== newPath) {
    if (findMaterialFile(m.slug)) {
      return NextResponse.json(
        { error: `Новый slug '${m.slug}' уже занят другим материалом` },
        { status: 409 }
      )
    }
    unlinkSync(oldPath)
  }

  try {
    writeMaterialFile(m)
    const { count, warnings } = await rebuildFromFiles()
    return NextResponse.json({
      ok: true,
      slug: m.slug,
      count,
      warnings,
      file: newPath,
    })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isAuthedRequest(request)) return unauthorized()

  const slug = await resolveSlug(params)
  if (!findMaterialFile(slug)) {
    return NextResponse.json(
      { error: `Материал '${slug}' не найден` },
      { status: 404 }
    )
  }

  try {
    deleteMaterialFile(slug)
    const { count } = await rebuildFromFiles()
    return NextResponse.json({ ok: true, slug, count })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    )
  }
}
