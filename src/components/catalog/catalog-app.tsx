'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Header } from './header'
import { Hero } from './hero'
import { CategoryNav } from './category-nav'
import { CatalogSections } from './sections'
import { SearchResults } from './search-results'
import { MaterialView } from './material-view'
import { Manifesto } from './manifesto'
import { FreshMaterials } from './fresh'
import { Footer } from './footer'
import { CATEGORIES } from '@/lib/categories'
import { STATIC_MODE, staticSearch } from '@/lib/static-catalog'
import {
  type MaterialMeta,
  type SearchResultItem,
} from '@/lib/material-types'

interface CatalogAppProps {
  materials: MaterialMeta[]
}

export function CatalogApp({ materials }: CatalogAppProps) {
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const [category, setCategory] = useState<'all' | string>('all')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResultItem[] | null>(null)
  const [total, setTotal] = useState(0)
  const [searching, setSearching] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Только очистка внешних ресурсов при размонтировании
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      abortRef.current?.abort()
    }
  }, [])

  // Глубокие ссылки ?m=slug: открытие статьи по ссылке из браузера
  // и синхронизация с кнопкой «назад» браузера (popstate)
  useEffect(() => {
    const valid = (s: string | null): s is string =>
      Boolean(s) && materials.some((m) => m.slug === s)

    const deep = new URLSearchParams(window.location.search).get('m')
    let timer: ReturnType<typeof setTimeout> | null = null
    if (valid(deep)) {
      // после гидратации открываем материал из ссылки
      timer = setTimeout(() => setOpenSlug(deep), 0)
    }

    const onPop = () => {
      const s = new URLSearchParams(window.location.search).get('m')
      setOpenSlug(valid(s) ? s : null)
    }
    window.addEventListener('popstate', onPop)
    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('popstate', onPop)
    }
  }, [materials])

  function runSearch(trimmed: string) {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    // Статическая сборка: поиск по локальному JSON вместо API
    if (STATIC_MODE) {
      staticSearch(trimmed)
        .then((j) => {
          setResults(j.items)
          setTotal(j.total)
        })
        .catch(() => {
          setResults([])
          setTotal(0)
        })
        .finally(() => setSearching(false))
      return
    }
    fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((j: { items?: SearchResultItem[]; total?: number }) => {
        setResults(j.items ?? [])
        setTotal(j.total ?? 0)
      })
      .catch((e: unknown) => {
        if (e instanceof Error && e.name === 'AbortError') return
        setResults([])
        setTotal(0)
      })
      .finally(() => setSearching(false))
  }

  /** Живой поиск: вся логика в обработчике, задержка 300 мс */
  function handleQueryChange(q: string) {
    setQuery(q)
    if (timerRef.current) clearTimeout(timerRef.current)
    const trimmed = q.trim()
    if (trimmed.length < 2) {
      abortRef.current?.abort()
      setResults(null)
      setTotal(0)
      setSearching(false)
      return
    }
    setSearching(true)
    timerRef.current = setTimeout(() => runSearch(trimmed), 300)
  }

  const searchActive = query.trim().length >= 2

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const m of materials) {
      map[m.category] = (map[m.category] ?? 0) + 1
    }
    return map
  }, [materials])

  const totalWords = useMemo(
    () => materials.reduce((a, m) => a + m.wordCount, 0),
    [materials]
  )
  const totalHours = useMemo(
    () => Math.round(materials.reduce((a, m) => a + m.readingTime, 0) / 60),
    [materials]
  )

  function cleanUrl() {
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname)
    }
  }

  function openMaterial(slug: string) {
    setOpenSlug(slug)
    handleQueryChange('')
    window.history.pushState(
      { m: slug },
      '',
      `?m=${encodeURIComponent(slug)}`
    )
    window.scrollTo({ top: 0 })
  }

  /** Закрытие статьи: если открывали в этой сессии — история назад,
   *  иначе просто чистим URL (статья открыта по внешней ссылке) */
  function closeArticle() {
    const state = window.history.state as { m?: string } | null
    if (state && typeof state === 'object' && 'm' in state) {
      window.history.back() // popstate закроет статью и уберёт ?m=
    } else {
      setOpenSlug(null)
      cleanUrl()
    }
    window.scrollTo({ top: 0 })
  }

  function goHome() {
    setOpenSlug(null)
    setCategory('all')
    handleQueryChange('')
    cleanUrl()
    window.scrollTo({ top: 0 })
  }

  function selectCategory(id: 'all' | string) {
    setCategory(id)
    setOpenSlug(null)
    handleQueryChange('')
    cleanUrl()
    requestAnimationFrame(() => {
      document
        .getElementById('catalog')
        ?.scrollIntoView({ behavior: 'smooth' })
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header
        query={query}
        onQueryChange={handleQueryChange}
        searching={searching}
        totalMaterials={materials.length}
        onHome={goHome}
      />

      {openSlug ? (
        <MaterialView
          key={openSlug}
          slug={openSlug}
          materials={materials}
          onBack={closeArticle}
          onOpen={openMaterial}
        />
      ) : searchActive || results !== null ? (
        <main className="flex-1">
          <SearchResults
            query={query.trim()}
            items={results ?? []}
            total={total}
            onOpen={openMaterial}
          />
        </main>
      ) : (
        <main className="flex-1">
          {category === 'all' ? (
            <>
              <Hero
                totalMaterials={materials.length}
                totalCategories={CATEGORIES.length}
                totalWords={totalWords}
                totalHours={totalHours}
              />
              <FreshMaterials materials={materials} />
            </>
          ) : (
            <div className="h-8" />
          )}

          <div id="catalog" className="scroll-mt-28">
            <CategoryNav
              active={category}
              onSelect={selectCategory}
              counts={counts}
              total={materials.length}
            />
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              <CatalogSections
                materials={materials}
                activeCategory={category}
                onOpen={openMaterial}
              />
            </div>
          </div>

          {category === 'all' ? <Manifesto /> : null}
        </main>
      )}

      <Footer onSelectCategory={selectCategory} />
    </div>
  )
}
