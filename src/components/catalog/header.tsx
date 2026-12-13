'use client'

import Link from 'next/link'
import { Search, Terminal, X, Moon, Sun, Loader2 } from 'lucide-react'
import { useTheme } from 'next-themes'

interface HeaderProps {
  query?: string
  onQueryChange?: (q: string) => void
  searching?: boolean
  totalMaterials?: number
  onHome?: () => void
}

export function Header({
  query = '',
  onQueryChange,
  searching = false,
  totalMaterials,
  onHome,
}: HeaderProps) {
  const { setTheme } = useTheme()

  const brandContent = (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 transition group-hover:border-emerald-500/70 group-hover:bg-emerald-500/20">
        <Terminal className="h-4 w-4" strokeWidth={2} />
      </span>
      <span className="flex flex-col items-start leading-none">
        <span className="text-[15px] font-semibold tracking-tight text-foreground">
          AI Копилка
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400/90">
          0 ₽ · без регистрации
        </span>
      </span>
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        {onHome ? (
          <button
            onClick={onHome}
            className="group flex items-center gap-2.5"
            aria-label="AI Копилка — на главную"
          >
            {brandContent}
          </button>
        ) : (
          <Link
            href="/"
            className="group flex items-center gap-2.5"
            aria-label="AI Копилка — на главную"
          >
            {brandContent}
          </Link>
        )}

        {onQueryChange ? (
          <div className="order-3 w-full sm:order-none sm:ml-auto sm:w-auto sm:flex-1 sm:max-w-md">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onQueryChange('')
                }}
                placeholder={
                  totalMaterials
                    ? `Поиск по ${totalMaterials} материалам…`
                    : 'Поиск по каталогу…'
                }
                aria-label="Поиск по каталогу"
                className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-9 font-mono text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-emerald-500/60 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
              />
              {searching ? (
                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-400" />
              ) : query ? (
                <button
                  onClick={() => onQueryChange('')}
                  aria-label="Очистить поиск"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <nav
            aria-label="Навигация в шапке"
            className="ml-auto flex items-center gap-4 font-mono text-xs text-muted-foreground"
          >
            <Link href="/" className="transition hover:text-emerald-400">
              Каталог
            </Link>
            <Link
              href="/about"
              className="hidden transition hover:text-emerald-400 sm:inline"
            >
              О проекте
            </Link>
            <Link
              href="/contacts"
              className="hidden transition hover:text-emerald-400 sm:inline"
            >
              Контакты
            </Link>
          </nav>
        )}

        <button
          onClick={() => {
            const isDark = document.documentElement.classList.contains('dark')
            setTheme(isDark ? 'light' : 'dark')
          }}
          aria-label="Переключить тему"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-input bg-card text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground ${
            onQueryChange ? '' : ''
          }`}
        >
          <Sun className="hidden h-4 w-4 dark:block" />
          <Moon className="h-4 w-4 dark:hidden" />
        </button>
      </div>
    </header>
  )
}
