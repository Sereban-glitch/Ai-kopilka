import type { Metadata } from 'next'
import { Mail, Clock, ShieldCheck, Github } from 'lucide-react'
import { GITHUB_REPO_URL } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Контакты — AI Копилка',
  description:
    'Как связаться с редакцией AI Копилки: почта для вопросов, замечаний об ошибках, предложений материалов и сотрудничества.',
  alternates: { canonical: '/contacts' },
}

const EMAIL = 'daers024@gmail.com'

export default function ContactsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <a
        href="/"
        className="font-mono text-xs uppercase tracking-widest text-emerald-400 transition hover:text-emerald-300"
      >
        ← в каталог
      </a>

      <p className="mb-3 mt-10 font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
        контакты
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Напишите нам
      </h1>
      <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
        Мы читаем всю почту и отвечаем обычно в течение одного-двух дней.
        Письма на русском и украинском языках.
      </p>

      <div className="mt-8 rounded-2xl border border-border/70 bg-card/50 p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Mail className="h-4 w-4" />
          </span>
          <span className="font-semibold text-foreground">Почта редакции</span>
        </div>
        <a
          href={`mailto:${EMAIL}`}
          className="mt-3 block font-mono text-lg text-emerald-400 underline-offset-4 hover:underline"
        >
          {EMAIL}
        </a>
      </div>

      <div className="mt-4 rounded-2xl border border-border/70 bg-card/50 p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Github className="h-4 w-4" />
          </span>
          <span className="font-semibold text-foreground">
            Исходники и обратная связь
          </span>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Исходники и материалы каталога доступны в публичном репозитории.
          Об ошибках можно написать редакции или сообщить на GitHub.
          Обращения на GitHub публичны и требуют аккаунта.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
          >
            github.com/Sereban-glitch/Ai-kopilka
          </a>
          <a
            href={`${GITHUB_REPO_URL}/issues/new?template=bug.md`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
          >
            Сообщить об ошибке
          </a>
          <a
            href={`${GITHUB_REPO_URL}/issues/new?template=suggest.md`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-mono text-xs text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
          >
            Предложить материал
          </a>
        </div>
      </div>

      <div className="mt-8 space-y-5 leading-7 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">
          О чём можно писать
        </h2>
        <ul className="space-y-3">
          <li className="flex gap-3">
            <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <span className="font-medium text-foreground">
                Ошибки и неточности
              </span>{' '}
              — если в материале устаревшая цена, неверная команда или ссылка,
              скажите, мы поправим.
            </span>
          </li>
          <li className="flex gap-3">
            <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <span className="font-medium text-foreground">
                Предложения материалов
              </span>{' '}
              — расскажите, какой темы не хватает в копилке.
            </span>
          </li>
          <li className="flex gap-3">
            <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <span className="font-medium text-foreground">
                Сотрудничество и реклама
              </span>{' '}
              — обсудим формат, который не мешает чтению.
            </span>
          </li>
          <li className="flex gap-3">
            <Clock className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <span className="font-medium text-foreground">
                Вопросы по материалам
              </span>{' '}
              — если что-то не получилось по нашим гайдам, опишите шаг —
              подскажем.
            </span>
          </li>
        </ul>

        <p className="pt-2 text-sm">
          Вопросы об обработке персональных данных — на ту же почту, подробнее
          в{' '}
          <a
            href="/privacy"
            className="text-emerald-400 underline-offset-4 hover:underline"
          >
            политике конфиденциальности
          </a>
          .
        </p>
      </div>
    </main>
  )
}
