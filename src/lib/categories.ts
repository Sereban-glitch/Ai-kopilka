export type CategoryId =
  | 'skills'
  | 'agents'
  | 'api'
  | 'local'
  | 'models'
  | 'courses'
  | 'promo'

export interface CategoryMeta {
  id: CategoryId
  label: string
  short: string
  tagline: string
  color: string
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'skills',
    label: 'Skills и плагины',
    short: 'Skills',
    tagline: 'Расширяем CLI-агентов: скиллы, MCP-серверы и плагины',
    color: '#34d399',
  },
  {
    id: 'agents',
    label: 'Агенты',
    short: 'Агенты',
    tagline: 'CLI-агенты, автономный кодинг и мультиагентные системы',
    color: '#a3e635',
  },
  {
    id: 'api',
    label: 'API',
    short: 'API',
    tagline: 'Маршрутизация, лимиты и экономная работа с LLM API',
    color: '#fbbf24',
  },
  {
    id: 'local',
    label: 'Локальный AI',
    short: 'Локально',
    tagline: 'Ollama, llama.cpp, LM Studio — ИИ без облака и подписок',
    color: '#fb923c',
  },
  {
    id: 'models',
    label: 'Модели',
    short: 'Модели',
    tagline: 'Сравнения моделей, цены, квантование и бенчмарки',
    color: '#f472b6',
  },
  {
    id: 'courses',
    label: 'Курсы',
    short: 'Курсы',
    tagline: 'Бесплатные курсы по ИИ, агентам и машинному обучению',
    color: '#c084fc',
  },
  {
    id: 'promo',
    label: 'Промокоды и скидки',
    short: 'Промо',
    tagline: 'Проверяемые офферы и легальные способы бесплатного доступа',
    color: '#2dd4bf',
  },
]

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id)

export function getCategory(id: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.id === id)
}

export const MATERIAL_TYPES = [
  'гайд',
  'обзор',
  'сравнение',
  'разбор',
  'курс',
  'оффер',
  'инструмент',
] as const

export const DIFFICULTIES = ['новичок', 'средний', 'продвинутый'] as const

export type Difficulty = (typeof DIFFICULTIES)[number]

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; className: string }
> = {
  новичок: {
    label: 'новичок',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  },
  средний: {
    label: 'средний',
    className: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  продвинутый: {
    label: 'продвинутый',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
  },
}
