'use client'

import { ArrowDown, HeartHandshake } from 'lucide-react'
import { formatNumber, plural } from '@/lib/material-types'

interface HeroProps {
  totalMaterials: number
  totalCategories: number
  totalWords: number
  totalHours: number
}

export function Hero({
  totalMaterials,
  totalCategories,
  totalWords,
  totalHours,
}: HeroProps) {
  const stats: { value: string; label: string }[] = [
    {
      value: String(totalMaterials),
      label: plural(totalMaterials, ['материал', 'материала', 'материалов']),
    },
    {
      value: String(totalCategories),
      label: plural(totalCategories, ['раздел', 'раздела', 'разделов']),
    },
    { value: formatNumber(totalWords), label: 'слов практики' },
    { value: `~${totalHours} ч`, label: 'чтения' },
  ]

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
            свободный каталог · ноябрь 2026
          </p>
          <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
            Вся копилка знаний по ИИ —{' '}
            <span className="text-emerald-400">бесплатно и без размытия</span>
          </h1>
          <p className="mt-4 max-w-xl text-pretty leading-7 text-muted-foreground">
            Практические материалы об ИИ-агентах, кодинге, API и локальных
            моделях. Полные тексты, команды и ссылки открыты сразу — без
            подписок, платных «размытых» фрагментов и единоразовых оплат.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#catalog"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400"
            >
              Смотреть каталог
              <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#manifesto"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition hover:border-emerald-500/50"
            >
              <HeartHandshake className="h-4 w-4 text-emerald-400" />
              Почему это бесплатно
            </a>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-border/70 bg-card/60 px-3 py-2.5"
              >
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-mono text-lg font-semibold text-emerald-400">
                  {s.value}
                </dd>
                <dd className="mt-0.5 text-xs text-muted-foreground">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Терминальное окно */}
        <div
          className="overflow-hidden rounded-xl border border-border bg-[#0c0c0f] shadow-2xl shadow-emerald-950/40"
          aria-hidden="true"
        >
          <div className="flex items-center gap-2 border-b border-border/70 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
            <span className="ml-3 font-mono text-xs text-zinc-500">
              aikopilka — zsh
            </span>
          </div>
          <div className="space-y-2 p-5 font-mono text-[13px] leading-relaxed sm:text-sm">
            <p>
              <span className="mr-2 text-emerald-400">$</span>
              <span className="text-zinc-200">aikopilka open --all --free</span>
            </p>
            <p className="text-zinc-400">
              → открыто{' '}
              <span className="text-emerald-400">{totalMaterials} материалов</span>{' '}
              в {totalCategories} разделах
            </p>
            <p className="text-[11.5px] text-zinc-400 sm:text-[13px]">
              → skills · agents · api · local · models · courses · promo
            </p>
            <p className="text-zinc-400">
              → размытие текста:{' '}
              <span className="text-emerald-400">отключено</span>
            </p>
            <p className="text-zinc-400">
              → цена доступа:{' '}
              <span className="text-emerald-400">0 ₽ навсегда</span>
            </p>
            <p className="text-zinc-400">
              → подписка: <span className="text-emerald-400">не требуется</span>
            </p>
            <p>
              <span className="mr-2 text-emerald-400">$</span>
              <span className="cursor-blink text-emerald-400">▌</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
