import { NextRequest, NextResponse } from 'next/server'
import {
  checkPassword,
  isAdminConfigured,
  setSessionCookie,
} from '@/lib/admin-auth'

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: 'Админка не настроена: задайте ADMIN_PASSWORD в .env' },
      { status: 503 }
    )
  }

  let password = ''
  try {
    const body = (await request.json()) as { password?: unknown }
    password = typeof body.password === 'string' ? body.password : ''
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON' }, { status: 400 })
  }

  if (!checkPassword(password)) {
    return NextResponse.json({ error: 'Неверный пароль' }, { status: 401 })
  }

  return setSessionCookie(NextResponse.json({ ok: true }))
}
