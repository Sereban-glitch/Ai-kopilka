// Админка: принудительная пересборка индекса из .md-файлов
// (например, после ручной правки файлов на диске).

import { NextRequest, NextResponse } from 'next/server'
import { isAuthedRequest, unauthorized } from '@/lib/admin-auth'
import { rebuildFromFiles } from '@/lib/content-pipeline'

export async function POST(request: NextRequest) {
  if (!isAuthedRequest(request)) return unauthorized()

  try {
    const { count, warnings } = await rebuildFromFiles()
    return NextResponse.json({ ok: true, count, warnings })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    )
  }
}
