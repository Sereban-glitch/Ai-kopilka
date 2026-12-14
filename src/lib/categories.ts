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
  /** SEO: переопределяют title/description страницы раздела (URL и canonical не меняются) */
  seoTitle?: string
  seoDescription?: string
  /** Вводный абзац под шапкой раздела (первый экран) */
  intro?: string
  /** «С чего начать»: слаги материалов, с которых новичку удобно начать раздел */
  starters?: string[]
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
    // SEO-пилот: под реальные запросы «курсы по ИИ» / «бесплатные курсы по ИИ»
    seoTitle: 'Бесплатные курсы по ИИ и машинному обучению',
    seoDescription:
      'Бесплатные курсы по ИИ и машинному обучению: CS50 AI от Гарварда, короткие курсы DeepLearning.AI, Hugging Face Agents Course, материалы Anthropic и OpenAI — от первого Python до мультиагентных систем.',
    intro:
      'Доступ к материалам, задания и подтверждение прохождения у платформ устроены по-разному: у CS50 AI есть бесплатный сертификат CS50, если набрать не менее 70% по каждому проекту, а верифицированный сертификат edX оформляется отдельно и платно; у Hugging Face бесплатно всё вплоть до сертификата; для некоторых специализаций DeepLearning.AI на Coursera доступен бесплатный пробный период — условия полного доступа и получения сертификата проверяйте на странице программы; у коротких курсов DeepLearning.AI формального сертификата нет — отметка о прохождении доступна только подписчикам Pro. В обзорах это разобрано по первоисточникам. Новичкам удобно стартовать с трёх материалов ниже: промптинг, основы ML, затем агенты и RAG.',
    starters: ['course-anthropic', 'course-google-ml', 'course-deeplearning-ai'],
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
