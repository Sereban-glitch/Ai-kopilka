import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Политика конфиденциальности — AI Копилка',
  description:
    'Какие данные обрабатывает сайт AI Копилка: серверные логи, cookies, рекламные технологии Google AdSense и ваши права.',
  alternates: { canonical: '/privacy' },
}

const EMAIL = 'daers024@gmail.com'

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <a
        href="/"
        className="font-mono text-xs uppercase tracking-widest text-emerald-400 transition hover:text-emerald-300"
      >
        ← в каталог
      </a>

      <p className="mb-3 mt-10 font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
        документы
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Политика конфиденциальности
      </h1>
      <p className="mt-3 font-mono text-xs text-muted-foreground">
        Действует с 27 ноября 2026 года
      </p>

      <div className="mt-8 space-y-5 leading-7 text-muted-foreground">
        <p>
          Эта политика объясняет, какие данные обрабатывает сайт{' '}
          <span className="font-mono text-foreground">aikopilka.pp.ua</span>{' '}
          («AI Копилка», далее — «сайт») и какие у вас есть права. Мы старались
          собрать ровно то, что реально происходит, без юридической воды.
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          1. Какие данные мы собираем
        </h2>
        <p>
          Сайт не требует регистрации и не спрашивает имя, телефон или другие
          персональные данные. Технически обрабатываются стандартные
          серверные логи хостинга Cloudflare: IP-адрес, тип браузера, время
          запроса и запрошенные страницы. Они используются для защиты от
          злоупотреблений и агрегированной статистики посещений.
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          2. Cookies и локальное хранилище
        </h2>
        <p>
          Сайт хранит в вашем браузере только настройку темы оформления
          (светлая или тёмная) — в localStorage. Аналитических и
          трекинговых cookie мы сами не устанавливаем.
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          3. Реклама и Google AdSense
        </h2>
        <p>
          На страницах сайта может показываться реклама Google. В этом случае
          Google и его партнёры могут использовать cookies (включая cookie
          DoubleClick DART) для показа рекламы с учётом ваших предыдущих
          визитов на этот и другие сайты. Отключить персонализированную
          рекламу можно в настройках Google:{' '}
          <a
            href="https://adssettings.google.com"
            className="text-emerald-400 underline-offset-4 hover:underline"
          >
            adssettings.google.com
          </a>
          . Как Google использует данные — описано в{' '}
          <a
            href="https://policies.google.com/technologies/ads"
            className="text-emerald-400 underline-offset-4 hover:underline"
          >
            политике Google о рекламных технологиях
          </a>
          .
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          4. Сторонние ссылки
        </h2>
        <p>
          Материалы каталога содержат ссылки на внешние сайты (документацию,
          сервисы, курсы). После перехода действуют правила конфиденциальности
          этих сайтов — мы за них не отвечаем.
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          5. Дети
        </h2>
        <p>
          Сайт не ориентирован на детей младше 13 лет и не собирает их
          персональные данные сознательно.
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          6. Ваши права и связь с нами
        </h2>
        <p>
          Мы не продаём и не передаём ваши данные третьим лицам, кроме
          описанных выше случаев работы инфраструктуры и рекламы. Если у вас
          есть вопрос об обработке данных — напишите на{' '}
          <a
            href={`mailto:${EMAIL}`}
            className="font-mono text-emerald-400 underline-offset-4 hover:underline"
          >
            {EMAIL}
          </a>
          .
        </p>

        <h2 className="pt-4 text-xl font-semibold text-foreground">
          7. Изменения политики
        </h2>
        <p>
          Если политика изменится, мы обновим дату действия на этой странице.
          Существенные изменения будут подчеркнуты в тексте.
        </p>
      </div>
    </main>
  )
}
