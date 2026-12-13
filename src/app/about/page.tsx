import type { Metadata } from 'next'
import { Terminal } from 'lucide-react'
import { SITE_STATS } from '@/data/site-stats'

export const metadata: Metadata = {
  title: 'О проекте — AI Копилка',
  description:
    'Что такое AI Копилка: свободный каталог практических материалов об ИИ на русском языке. Как устроен, почему бесплатный и на чём работает.',
  alternates: { canonical: '/about' },
}

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <a
        href="/"
        className="font-mono text-xs uppercase tracking-widest text-emerald-400 transition hover:text-emerald-300"
      >
        ← в каталог
      </a>

      <p className="mb-3 mt-10 font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
        о проекте
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        AI Копилка — свободная база знаний по ИИ
      </h1>

      <div className="mt-8 space-y-5 leading-7 text-muted-foreground">
        <p>
          <span className="font-semibold text-foreground">AI Копилка</span> —
          бесплатный каталог практических материалов об искусственном
          интеллекте на русском языке. Агенты и скиллы, работа с API, локальные
          модели, честные сравнения, курсы и проверяемые скидки — сейчас в
          копилке {SITE_STATS.materials} материалов, и она пополняется.
        </p>
        <p>
          Каждый материал — оригинальный текст, написанный по официальной
          документации и открытым публикациям, со ссылками на первоисточники.
          Никаких «превью до половины текста» и кнопок «купить доступ»:
          полные тексты открыты сразу и целиком.
        </p>
        <p>
          Идея такого открытого каталога не нова — вдохновлением для нас
          послужил проект{' '}
          <a
            href="https://openkone.vc"
            className="text-emerald-400 underline-offset-4 hover:underline"
          >
            OPENKONE
          </a>
          . Мы сделали свой, русскоязычный и полностью бесплатный вариант.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">
          Почему бесплатно
        </h2>
        <p>
          Проект живёт на бесплатных технологиях: домен в украинской зоне
          .pp.ua и хостинг Cloudflare Pages не стоят ни копейки. Развитию
          каталога может помогать аккуратная реклама — она появится только в
          ненавязчивом виде и никогда не будет влиять на содержание текстов.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">
          Как устроено
        </h2>
        <p>
          Сайт собран на Next.js и публикуется как статическая страница —
          поэтому он быстрый и работает без сбоев. Весь каталог
          распространяется по лицензии CC BY 4.0: цитируйте, переводите и
          форкайте свободно — с указанием ссылки на источник.
        </p>
      </div>

      <div className="mt-10 rounded-2xl border border-border/70 bg-card/50 p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Terminal className="h-4 w-4" />
          </span>
          <span className="font-semibold tracking-tight text-foreground">
            AI Копилка
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Нашли ошибку или хотите предложить материал?{' '}
          <a
            href="/contacts"
            className="text-emerald-400 underline-offset-4 hover:underline"
          >
            Напишите нам
          </a>{' '}
          — мы читаем всю почту.
        </p>
      </div>
    </main>
  )
}
