import Link from 'next/link'
import { Terminal } from 'lucide-react'
import { CATEGORIES } from '@/lib/categories'
import { Header } from '@/components/catalog/header'
import { Footer } from '@/components/catalog/footer'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Terminal className="h-6 w-6" />
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
            ошибка 404
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Страница не найдена
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Возможно, адрес устарел или материал переехал в отдельный раздел.
            Все 90 бесплатных гайдов доступны в каталоге.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400"
            >
              Перейти в каталог
            </Link>
            <Link
              href="/about"
              className="inline-flex h-10 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition hover:border-emerald-500/50"
            >
              О проекте
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {CATEGORIES.map((c) => (
              <Link
                key={c.id}
                href={`/category/${c.id}`}
                className="rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/40 hover:text-foreground"
              >
                {c.short}
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
