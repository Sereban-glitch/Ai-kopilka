'use client'

import Link from 'next/link'
import { Terminal } from 'lucide-react'
import { CATEGORIES } from '@/lib/categories'
import { STATIC_MODE } from '@/lib/static-catalog'

interface FooterProps {
  onSelectCategory?: (id: 'all' | string) => void
}

export function Footer({ onSelectCategory }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-border/70 bg-card/40">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                <Terminal className="h-4 w-4" />
              </span>
              <span className="font-semibold tracking-tight text-foreground">
                AI Копилка
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Свободный каталог практических знаний по ИИ: агенты, кодинг, API,
              локальные модели, курсы и проверяемые скидки.
            </p>
            <p className="mt-3 font-mono text-[11px] text-muted-foreground/70">
              собрано по открытым источникам · проверено ноябрь 2026
            </p>
          </div>

          <nav aria-label="Разделы в футере">
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Разделы
            </p>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-2">
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/category/${c.id}`}
                    onClick={
                      onSelectCategory
                        ? (e) => {
                            if (
                              !e.metaKey &&
                              !e.ctrlKey &&
                              !e.shiftKey &&
                              !e.altKey
                            ) {
                              e.preventDefault()
                              onSelectCategory(c.id)
                            }
                          }
                        : undefined
                    }
                    className="text-sm text-muted-foreground transition hover:text-emerald-400"
                  >
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Проект">
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Проект
            </p>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/about"
                  className="text-sm text-muted-foreground transition hover:text-emerald-400"
                >
                  О проекте
                </Link>
              </li>
              <li>
                <Link
                  href="/contacts"
                  className="text-sm text-muted-foreground transition hover:text-emerald-400"
                >
                  Контакты
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-sm text-muted-foreground transition hover:text-emerald-400"
                >
                  Политика конфиденциальности
                </Link>
              </li>
              <li>
                <a
                  href="/rss.xml"
                  className="text-sm text-muted-foreground transition hover:text-emerald-400"
                >
                  RSS-лента
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border/60 pt-6 font-mono text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            © 2026 AI Копилка · лицензия CC BY 4.0 — копируйте свободно
          </span>
          <span className="flex items-center gap-4">
            <span>без подписок · без размытия · без регистрации</span>
            {!STATIC_MODE && (
              <Link
                href="/admin"
                className="text-muted-foreground/40 transition hover:text-emerald-400"
                title="Панель управления материалами"
              >
                админка
              </Link>
            )}
          </span>
        </div>
      </div>
    </footer>
  )
}
