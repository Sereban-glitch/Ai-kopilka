'use client'

// Админ-панель «AI Копилка».
// Открывается по адресу /admin, вход по паролю из .env (ADMIN_PASSWORD).
// Позволяет добавлять, править и удалять материалы каталога без кода:
// изменения пишутся в .md-файлы и мгновенно появляются на сайте.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Terminal,
  Plus,
  RefreshCw,
  LogOut,
  Search,
  Pencil,
  Trash2,
  ArrowLeft,
  Lock,
  Loader2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { CATEGORIES } from '@/lib/categories'
import { formatDateRu } from '@/lib/material-types'
import { MaterialEditor, type EditorMaterial } from './material-editor'

interface MaterialRow {
  slug: string
  title: string
  description: string
  category: string
  type: string
  difficulty: string
  readingTime: number
  featured: boolean
  dateAdded: string
  tags: string[]
  content: string
  wordCount: number
  file: string
}

type Phase = 'checking' | 'login' | 'ready'
type Editing = { mode: 'new' } | { mode: 'edit'; material: MaterialRow } | null

export function AdminApp() {
  const router = useRouter()
  const { toast } = useToast()
  const [phase, setPhase] = useState<Phase>('checking')
  const [materials, setMaterials] = useState<MaterialRow[]>([])
  const [editing, setEditing] = useState<Editing>(null)
  const [filter, setFilter] = useState('')
  const [catFilter, setCatFilter] = useState<string>('all')
  const [busy, setBusy] = useState(false)
  const loadedRef = useRef(false)

  // Проверка сессии при монтировании (async-колбэк, не синхронный setState)
  useEffect(() => {
    fetch('/api/admin/session')
      .then((r) => r.json())
      .then((j: { authed: boolean }) => {
        if (j.authed) {
          setPhase('ready')
          loadedRef.current = true
        } else {
          setPhase('login')
        }
      })
      .catch(() => setPhase('login'))
  }, [])

  const loadList = useCallback(async () => {
    setBusy(true)
    try {
      const r = await fetch('/api/admin/materials')
      if (r.status === 401) {
        setPhase('login')
        return
      }
      const j = (await r.json()) as {
        materials: MaterialRow[]
        errors: string[]
        warningsCount: number
      }
      setMaterials(j.materials ?? [])
      if (j.errors?.length) {
        toast({
          title: 'Ошибки в файлах контента',
          description: j.errors[0],
          variant: 'destructive',
        })
      }
    } catch {
      toast({ title: 'Не удалось загрузить список', variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }, [toast])

  // Загружаем список, когда сессия подтверждена
  useEffect(() => {
    if (phase === 'ready' && loadedRef.current) {
      loadedRef.current = false
      void loadList()
    }
  }, [phase, loadList])

  async function handleLogin(password: string) {
    setBusy(true)
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (r.ok) {
        loadedRef.current = true
        setPhase('ready')
      } else {
        const j = (await r.json().catch(() => ({}))) as { error?: string }
        toast({
          title: 'Вход не выполнен',
          description: j.error ?? 'Неверный пароль',
          variant: 'destructive',
        })
      }
    } catch {
      toast({ title: 'Ошибка сети', variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
    setMaterials([])
    setEditing(null)
    setPhase('login')
  }

  async function handleRebuild() {
    setBusy(true)
    try {
      const r = await fetch('/api/admin/rebuild', { method: 'POST' })
      const j = (await r.json()) as { count?: number; error?: string }
      if (r.ok) {
        toast({
          title: 'Каталог пересобран',
          description: `В индексе ${j.count} материалов`,
        })
        await loadList()
      } else {
        toast({ title: 'Ошибка пересборки', description: j.error, variant: 'destructive' })
      }
    } finally {
      setBusy(false)
    }
  }

  function handleSaved() {
    setEditing(null)
    void loadList()
    router.refresh()
  }

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return materials.filter((m) => {
      if (catFilter !== 'all' && m.category !== catFilter) return false
      if (!q) return true
      return (
        m.title.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [materials, filter, catFilter])

  const totalWords = useMemo(
    () => materials.reduce((a, m) => a + m.wordCount, 0),
    [materials]
  )

  if (phase === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
      </div>
    )
  }

  if (phase === 'login') {
    return <LoginScreen busy={busy} onLogin={handleLogin} />
  }

  if (editing) {
    const initial: EditorMaterial | null =
      editing.mode === 'edit' ? editing.material : null
    return (
      <div className="min-h-screen bg-background">
        <AdminHeader
          total={materials.length}
          totalWords={totalWords}
          onLogout={handleLogout}
          right={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(null)}
              className="font-mono"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> К списку
            </Button>
          }
        />
        <MaterialEditor
          key={editing.mode === 'edit' ? editing.material.slug : 'new'}
          initial={initial}
          onCancel={() => setEditing(null)}
          onSaved={handleSaved}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader
        total={materials.length}
        totalWords={totalWords}
        onLogout={handleLogout}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => setEditing({ mode: 'new' })}
              className="font-mono"
            >
              <Plus className="h-3.5 w-3.5" /> Новый материал
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRebuild}
              disabled={busy}
              className="font-mono"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              Пересобрать
            </Button>
          </div>
        }
      />

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        {/* Фильтры */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Поиск по названию, slug или тегам…"
              className="pl-9 font-mono text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <CategoryChip
              active={catFilter === 'all'}
              label={`все · ${materials.length}`}
              onClick={() => setCatFilter('all')}
            />
            {CATEGORIES.map((c) => {
              const n = materials.filter((m) => m.category === c.id).length
              return (
                <CategoryChip
                  key={c.id}
                  active={catFilter === c.id}
                  label={`${c.short} · ${n}`}
                  color={c.color}
                  onClick={() => setCatFilter(c.id)}
                />
              )
            })}
          </div>
        </div>

        {/* Таблица */}
        <div className="mt-6 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border bg-card/60 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 text-left">Материал</th>
                <th className="px-3 py-3 text-left">Раздел</th>
                <th className="px-3 py-3 text-left">Тип</th>
                <th className="px-3 py-3 text-right">Слова</th>
                <th className="px-3 py-3 text-left">Добавлен</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => {
                const cat = CATEGORIES.find((c) => c.id === m.category)
                return (
                  <tr
                    key={m.slug}
                    className="border-b border-border/50 last:border-0 hover:bg-secondary/40"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium leading-snug text-foreground">
                        {m.title}
                        {m.featured ? (
                          <span className="ml-2 font-mono text-[10px] uppercase text-emerald-400">
                            featured
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        {m.slug}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className="font-mono text-xs"
                        style={{ color: cat?.color }}
                      >
                        {cat?.short ?? m.category}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {m.type}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-muted-foreground">
                      {m.wordCount}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                      {formatDateRu(m.dateAdded)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditing({ mode: 'edit', material: m })}
                          className="h-8 w-8 p-0"
                          aria-label={`Редактировать ${m.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <DeleteButton
                          material={m}
                          onDeleted={handleSaved}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    <FileText className="mx-auto mb-3 h-8 w-8 opacity-40" />
                    {materials.length === 0
                      ? 'Список пуст или ещё загружается'
                      : 'Ничего не найдено по фильтру'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <p className="mt-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
          источник правды — .md-файлы в src/content/materials · после правки
          индекс SQLite пересобирается автоматически · сайт обновляется сразу
        </p>
      </main>
    </div>
  )
}

function AdminHeader({
  total,
  totalWords,
  onLogout,
  right,
}: {
  total: number
  totalWords: number
  onLogout: () => void
  right?: React.ReactNode
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-border/70 bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Terminal className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">
              AI Копилка · админка
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {total} материалов · {totalWords.toLocaleString('ru-RU')} слов
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {right}
          <Button
            size="sm"
            variant="ghost"
            onClick={onLogout}
            className="font-mono text-muted-foreground"
          >
            <LogOut className="h-3.5 w-3.5" /> Выйти
          </Button>
        </div>
      </div>
    </header>
  )
}

function CategoryChip({
  active,
  label,
  color,
  onClick,
}: {
  active: boolean
  label: string
  color?: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1 font-mono text-[11px] transition ${
        active
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400'
          : 'border-border text-muted-foreground hover:border-emerald-500/30 hover:text-foreground'
      }`}
      style={active && color ? { color, borderColor: color + '80' } : undefined}
    >
      {label}
    </button>
  )
}

function DeleteButton({
  material,
  onDeleted,
}: {
  material: MaterialRow
  onDeleted: () => void
}) {
  const { toast } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function doDelete() {
    setBusy(true)
    try {
      const r = await fetch(`/api/admin/materials/${encodeURIComponent(material.slug)}`, {
        method: 'DELETE',
      })
      const j = (await r.json().catch(() => ({}))) as { error?: string }
      if (r.ok) {
        toast({
          title: 'Материал удалён',
          description: `${material.title} (${material.file})`,
        })
        onDeleted()
      } else {
        toast({ title: 'Ошибка удаления', description: j.error, variant: 'destructive' })
      }
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="destructive"
          onClick={doDelete}
          disabled={busy}
          className="h-8 px-2 font-mono text-[11px]"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Точно?'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setConfirming(false)}
          className="h-8 px-2 font-mono text-[11px]"
        >
          Нет
        </Button>
      </div>
    )
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => setConfirming(true)}
      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
      aria-label={`Удалить ${material.title}`}
    >
      <Trash2 className="h-3.5 w-3.5" />
    </Button>
  )
}

function LoginScreen({
  busy,
  onLogin,
}: {
  busy: boolean
  onLogin: (password: string) => void
}) {
  const [password, setPassword] = useState('')

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              AI Копилка · админка
            </h1>
            <p className="font-mono text-[11px] text-muted-foreground">
              доступ только для редакторов
            </p>
          </div>
        </div>

        <form
          className="rounded-xl border border-border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (password) onLogin(password)
          }}
        >
          <label
            htmlFor="admin-password"
            className="mb-2 block font-mono text-xs text-muted-foreground"
          >
            пароль редактора
          </label>
          <Input
            id="admin-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            autoFocus
            className="font-mono"
          />
          <Button type="submit" className="mt-4 w-full font-mono" disabled={busy || !password}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Войти'}
          </Button>
          <p className="mt-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
            пароль задаётся переменной ADMIN_PASSWORD в файле .env
          </p>
        </form>
      </div>
    </div>
  )
}
