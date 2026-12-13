'use client'

// Редактор материала админ-панели: форма + живое превью Markdown.
// Сохранение пишет .md-файл и пересобирает индекс каталога.

import { useMemo, useState } from 'react'
import {
  Save,
  Eye,
  PencilLine,
  Loader2,
  Wand2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { CATEGORIES, MATERIAL_TYPES, DIFFICULTIES } from '@/lib/categories'
import { slugifyRu } from '@/lib/slugify'
import { Markdown } from '@/components/catalog/markdown'

export interface EditorMaterial {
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
}

const inputCls =
  'border-border bg-card text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-emerald-500/40'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function defaultMaterial(): EditorMaterial {
  return {
    slug: '',
    title: '',
    description: '',
    category: 'skills',
    type: 'гайд',
    difficulty: 'новичок',
    readingTime: 5,
    featured: false,
    dateAdded: today(),
    tags: [],
    content: '',
  }
}

function countWords(md: string): number {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length
}

export function MaterialEditor({
  initial,
  onCancel,
  onSaved,
}: {
  initial: EditorMaterial | null
  onCancel: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [m, setM] = useState<EditorMaterial>(initial ?? defaultMaterial())
  const [tagsStr, setTagsStr] = useState(initial ? initial.tags.join(', ') : '')
  const [slugTouched, setSlugTouched] = useState(Boolean(initial))
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  const words = useMemo(() => countWords(m.content), [m.content])
  const suggestedTime = Math.max(1, Math.round(words / 180))
  const isEdit = Boolean(initial)

  function set<K extends keyof EditorMaterial>(key: K, value: EditorMaterial[K]) {
    setM((prev) => {
      const next = { ...prev, [key]: value }
      // авто-slug из заголовка, пока пользователь не правил slug вручную
      if (key === 'title' && !slugTouched) {
        next.slug = slugifyRu(String(value))
      }
      return next
    })
  }

  function applySuggestedTime() {
    setM((prev) => ({ ...prev, readingTime: suggestedTime }))
  }

  async function handleSave() {
    setBusy(true)
    setErrors([])
    const payload = {
      ...m,
      tags: tagsStr
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    }
    try {
      const url = isEdit
        ? `/api/admin/materials/${encodeURIComponent(initial!.slug)}`
        : '/api/admin/materials'
      const r = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const j = (await r.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        errors?: string[]
        file?: string
        count?: number
        warnings?: string[]
      }
      if (r.ok) {
        toast({
          title: isEdit ? 'Материал обновлён' : 'Материал добавлен',
          description: `${j.file} · в каталоге ${j.count} материалов`,
        })
        if (j.warnings?.length) {
          toast({
            title: 'Предупреждения валидации',
            description: j.warnings[0],
          })
        }
        onSaved()
      } else {
        setErrors(j.errors ?? [j.error ?? 'Неизвестная ошибка'])
        toast({
          title: j.error ?? 'Ошибка сохранения',
          description: j.errors?.length ? 'Список ошибок — под формой' : undefined,
          variant: 'destructive',
        })
      }
    } catch {
      toast({ title: 'Ошибка сети', variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  const missingLinks = !/##\s+Полезные\s+ссылки/i.test(m.content)
  const hasH1 = /^#\s+/m.test(m.content.replace(/```[\s\S]*?```/g, ''))

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">
          {isEdit ? 'Редактирование материала' : 'Новый материал'}
        </h1>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPreview((p) => !p)}
            className="font-mono"
          >
            {preview ? (
              <>
                <PencilLine className="h-3.5 w-3.5" /> Правка
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Превью
              </>
            )}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCancel} className="font-mono">
            Отмена
          </Button>
          <Button size="sm" onClick={handleSave} disabled={busy || !m.title || !m.content} className="font-mono">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {isEdit ? 'Сохранить' : 'Опубликовать'}
          </Button>
        </div>
      </div>

      {errors.length > 0 ? (
        <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
          <p className="flex items-center gap-2 font-mono text-xs font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4" /> Ошибки валидации:
          </p>
          <ul className="mt-2 space-y-1 font-mono text-xs text-destructive/90">
            {errors.map((e, i) => (
              <li key={i}>— {e}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Основная колонка: заголовок и текст */}
        <div className={preview ? 'hidden' : 'space-y-4'}>
          <div>
            <Label htmlFor="f-title" className="font-mono text-xs text-muted-foreground">
              заголовок *
            </Label>
            <Input
              id="f-title"
              value={m.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Например: Бесплатный домен .BOND на год"
              className={`mt-1.5 ${inputCls}`}
            />
          </div>
          <div>
            <Label htmlFor="f-desc" className="font-mono text-xs text-muted-foreground">
              описание для карточки (1–2 предложения) *
            </Label>
            <Textarea
              id="f-desc"
              value={m.description}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              className={`mt-1.5 ${inputCls}`}
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="f-content" className="font-mono text-xs text-muted-foreground">
                текст материала (Markdown) *
              </Label>
              <span className="font-mono text-[11px] text-muted-foreground">
                {words} слов · ~{suggestedTime} мин чтения
              </span>
            </div>
            <Textarea
              id="f-content"
              value={m.content}
              onChange={(e) => set('content', e.target.value)}
              rows={24}
              placeholder={'## Раздел\n\nТекст материала…\n\n## Полезные ссылки\n- [Название](https://…)'}
              className={`mt-1.5 min-h-[420px] font-mono text-[13px] leading-relaxed ${inputCls}`}
            />
          </div>
        </div>

        {/* Превью */}
        {preview ? (
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="mb-4 text-xl font-bold tracking-tight text-foreground">
                {m.title || 'Без заголовка'}
              </h2>
              <Markdown content={m.content || '_пусто_'} />
            </div>
          </div>
        ) : null}

        {/* Боковая панель: метаданные */}
        {!preview ? (
          <aside className="space-y-4 rounded-xl border border-border bg-card/50 p-4">
            <div>
              <Label htmlFor="f-slug" className="font-mono text-xs text-muted-foreground">
                slug (URL) *
              </Label>
              <Input
                id="f-slug"
                value={m.slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  set('slug', e.target.value)
                }}
                placeholder="primer-materiala"
                className={`mt-1.5 font-mono text-xs ${inputCls}`}
              />
              <p className="mt-1 font-mono text-[10px] text-muted-foreground/70">
                латиница, цифры и дефисы; генерируется из заголовка
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="f-cat" className="font-mono text-xs text-muted-foreground">
                  раздел *
                </Label>
                <select
                  id="f-cat"
                  value={m.category}
                  onChange={(e) => set('category', e.target.value)}
                  className={`mt-1.5 w-full rounded-md border bg-card px-3 py-2 text-sm ${inputCls}`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="f-type" className="font-mono text-xs text-muted-foreground">
                  тип *
                </Label>
                <select
                  id="f-type"
                  value={m.type}
                  onChange={(e) => set('type', e.target.value)}
                  className={`mt-1.5 w-full rounded-md border bg-card px-3 py-2 text-sm ${inputCls}`}
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="f-diff" className="font-mono text-xs text-muted-foreground">
                  уровень *
                </Label>
                <select
                  id="f-diff"
                  value={m.difficulty}
                  onChange={(e) => set('difficulty', e.target.value)}
                  className={`mt-1.5 w-full rounded-md border bg-card px-3 py-2 text-sm ${inputCls}`}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="f-date" className="font-mono text-xs text-muted-foreground">
                  дата добавления *
                </Label>
                <Input
                  id="f-date"
                  type="date"
                  value={m.dateAdded}
                  onChange={(e) => set('dateAdded', e.target.value)}
                  className={`mt-1.5 font-mono text-xs ${inputCls}`}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="f-time" className="font-mono text-xs text-muted-foreground">
                время чтения, мин *
              </Label>
              <div className="mt-1.5 flex gap-2">
                <Input
                  id="f-time"
                  type="number"
                  min={1}
                  max={60}
                  value={m.readingTime}
                  onChange={(e) => set('readingTime', parseInt(e.target.value || '1', 10))}
                  className={`font-mono ${inputCls}`}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={applySuggestedTime}
                  className="shrink-0 font-mono text-[11px]"
                  title={`Рекомендовано из расчёта ${words} слов / 180 слов в минуту`}
                >
                  <Wand2 className="h-3.5 w-3.5" /> авто {suggestedTime}
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="f-tags" className="font-mono text-xs text-muted-foreground">
                теги (3–5, через запятую) *
              </Label>
              <Input
                id="f-tags"
                value={tagsStr}
                onChange={(e) => setTagsStr(e.target.value)}
                placeholder="домены, NicNames, бесплатно"
                className={`mt-1.5 font-mono text-xs ${inputCls}`}
              />
              {tagsStr.trim() ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {tagsStr
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((t, i) => (
                      <Badge key={i} variant="secondary" className="font-mono text-[10px]">
                        {t}
                      </Badge>
                    ))}
                </div>
              ) : null}
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
              <input
                type="checkbox"
                checked={m.featured}
                onChange={(e) => set('featured', e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span className="font-mono text-xs text-muted-foreground">
                рекомендуемый (featured — наверху раздела)
              </span>
            </label>

            {/* Живые подсказки качества */}
            <div className="space-y-1.5 border-t border-border pt-3 font-mono text-[11px]">
              <CheckState ok={words >= 250} text={`объём: ${words} слов`} />
              <CheckState ok={!missingLinks} text="раздел «Полезные ссылки»" />
              <CheckState ok={!hasH1} text="без заголовков '#' 1-го уровня" />
              {isEdit ? (
                <CheckState ok text={`файл: ${initial!.category}/${initial!.slug}.md`} />
              ) : null}
            </div>
          </aside>
        ) : null}
      </div>
    </main>
  )
}

function CheckState({ ok, text }: { ok: boolean; text: string }) {
  return (
    <p className={`flex items-center gap-1.5 ${ok ? 'text-emerald-400' : 'text-amber-400'}`}>
      {ok ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <AlertTriangle className="h-3 w-3 shrink-0" />}
      {text}
    </p>
  )
}
