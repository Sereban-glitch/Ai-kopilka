import type { MaterialFull } from './material-types'

export const SITE_URL = 'https://aikopilka.pp.ua'
export const SITE_NAME = 'AI Копилка'
/** Публичный репозиторий исходников сайта (обратная связь, issues) */
export const GITHUB_REPO_URL = 'https://github.com/Sereban-glitch/Ai-kopilka'

export interface FaqItem {
  question: string
  answer: string
}

/** Извлекает пары вопрос-ответ из секции «## Частые вопросы» (если есть) */
export function extractFaqItems(markdown: string): FaqItem[] {
  const secMatch = markdown.match(
    /^##\s+(?:Частые\s+вопросы|FAQ)[^\n]*\n([\s\S]*?)(?=\n##\s+|$)/im
  )
  if (!secMatch) return []

  const body = secMatch[1]
  const items: FaqItem[] = []
  const qaPattern = /^###\s+([^\n]+)\n+([\s\S]*?)(?=\n###\s+|$)/gm
  let match: RegExpExecArray | null
  while ((match = qaPattern.exec(body)) !== null) {
    const question = match[1].replace(/[*_`]/g, '').trim()
    const answer = match[2]
      .replace(/```[\s\S]*?```/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_`>#]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (question && answer) {
      items.push({ question, answer })
    }
  }
  return items.slice(0, 10)
}

export function buildWebsiteJsonLd(materialsCount: number, wordsCount: number) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'ru',
    description: `${materialsCount} бесплатных практических материалов по ИИ (${wordsCount} слов): агенты, кодинг, API, локальные модели, курсы и скидки.`,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
  }
}

export function buildArticleJsonLd(
  material: MaterialFull,
  categoryLabel: string
) {
  const articleUrl = `${SITE_URL}/material/${material.slug}`
  const categoryUrl = `${SITE_URL}/category/${material.category}`
  const imageUrl = `${SITE_URL}/og/${material.slug}.png`
  const faqs = extractFaqItems(material.content)

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      '@id': `${articleUrl}#article`,
      headline: material.title,
      description: material.description,
      datePublished: material.dateAdded,
      dateModified: material.dateAdded,
      inLanguage: 'ru',
      isAccessibleForFree: true,
      wordCount: material.wordCount,
      articleSection: categoryLabel,
      keywords: material.tags.join(', '),
      image: [imageUrl],
      mainEntityOfPage: articleUrl,
      author: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Каталог',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: categoryLabel,
          item: categoryUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: material.title,
          item: articleUrl,
        },
      ],
    },
  ]

  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    })
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}
