// Авторизация админ-панели «AI Копилка».
// Пароль задаётся переменной окружения ADMIN_PASSWORD (.env).
// Сессия — httpOnly-cookie со значением sha256(пароль + соль):
// сам пароль в браузер никогда не попадает.

import { createHash, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

export const ADMIN_COOKIE = 'aikopilka_admin'
const SALT = 'aikopilka-admin-v1'

export function adminPassword(): string {
  return process.env.ADMIN_PASSWORD ?? ''
}

/** Админка настроена (пароль задан и достаточно длинный) */
export function isAdminConfigured(): boolean {
  return adminPassword().length >= 8
}

function sessionToken(): string {
  return createHash('sha256')
    .update(adminPassword() + '::' + SALT)
    .digest('hex')
}

/** Сверка пароля (по длине и содержимому, timing-safe) */
export function checkPassword(input: string): boolean {
  if (!isAdminConfigured()) return false
  const a = Buffer.from(input)
  const b = Buffer.from(adminPassword())
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Запрос авторизован (cookie совпадает с текущим токеном) */
export function isAuthedRequest(request: NextRequest): boolean {
  if (!isAdminConfigured()) return false
  const value = request.cookies.get(ADMIN_COOKIE)?.value ?? ''
  const expected = sessionToken()
  const a = Buffer.from(value)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Ответ 401 для неавторизованных запросов */
export function unauthorized(): NextResponse {
  return NextResponse.json(
    { error: 'Требуется авторизация' },
    { status: 401 }
  )
}

/** Установить cookie сессии (30 дней) на ответе */
export function setSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(ADMIN_COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}

/** Стереть cookie сессии на ответе */
export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(ADMIN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return res
}
