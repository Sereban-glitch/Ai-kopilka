'use client'

import { BookOpen, EyeOff, BadgeCheck, HeartHandshake } from 'lucide-react'

const ITEMS = [
  {
    icon: BookOpen,
    title: 'Открытые источники',
    text: 'Каждый материал написан по официальной документации и открытым публикациям — со ссылками на первоисточники в конце каждого текста.',
  },
  {
    icon: EyeOff,
    title: 'Без размытия и paywall',
    text: 'Никаких «превью до половины текста» и кнопок «купить доступ»: полные тексты всех материалов открыты сразу и целиком.',
  },
  {
    icon: BadgeCheck,
    title: 'Проверяемые факты',
    text: 'Цены, лимиты и версии инструментов сверены с официальными источниками на ноябрь 2026. Там, где данные меняются, стоит честная пометка.',
  },
  {
    icon: HeartHandshake,
    title: 'Копируйте свободно',
    text: 'Каталог распространяется по лицензии CC BY 4.0: цитируйте, переводите и форкайте свободно — с указанием ссылки на источник.',
  },
]

export function Manifesto() {
  return (
    <section
      id="manifesto"
      aria-label="Почему всё бесплатно"
      className="mx-auto max-w-6xl scroll-mt-32 px-4 py-14 sm:px-6"
    >
      <div className="rounded-2xl border border-border/70 bg-card/50 p-6 sm:p-10">
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
          манифест
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Почему всё бесплатно
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
          Знания об ИИ-инструментах почти всегда уже лежат в открытых
          источниках — в официальной документации, репозиториях и блогах
          разработчиков. Мы собрали их в структурированный каталог и оставили
          открытыми. Платный доступ к ссылкам и текстам — модель, которая
          выглядит устаревшей.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ITEMS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-border/70 bg-card p-5"
            >
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mb-1.5 font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.text}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8 border-t border-border/60 pt-6 font-mono text-xs leading-relaxed text-muted-foreground">
          <span className="text-emerald-400">$</span> открытость — не баг, а
          фича
        </p>
      </div>
    </section>
  )
}
