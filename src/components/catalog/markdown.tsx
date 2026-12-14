'use client'

import { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ReactNode } from 'react'
import { CodeBlock } from './code-block'
import {
  buildHeadingAnchors,
  slugifyHeading,
} from '@/lib/heading-anchors'

/**
 * Рендер markdown-тела материала.
 * Поддерживает подмножество из src/content/FORMAT.md:
 * ## ### заголовки, списки, таблицы GFM, код-блоки с языком, ссылки, цитаты.
 *
 * Апгрейд: у ## и ### появляются id-якоря (для оглавления),
 * у код-блоков — кнопка «копировать».
 */

interface CodeProps {
  className?: string
  children?: ReactNode
}

type HastLike = { position?: { start?: { line?: number } } }

/** Текст из React-детей — для запасного id, если позиция узла недоступна */
function nodeText(children: ReactNode): string {
  if (typeof children === 'string') return children
  if (typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(nodeText).join('')
  if (children && typeof children === 'object' && 'props' in children) {
    return nodeText(
      (children as { props?: { children?: ReactNode } }).props?.children
    )
  }
  return ''
}

export function Markdown({ content }: { content: string }) {
  // id-якоря считаются из исходных строк — тот же алгоритм, что в Toc
  const anchorByLine = useMemo(() => {
    const map = new Map<number, string>()
    for (const h of buildHeadingAnchors(content)) map.set(h.line, h.id)
    return map
  }, [content])

  function headingId(
    node: unknown,
    children: ReactNode
  ): string | undefined {
    const line = (node as HastLike | null)?.position?.start?.line
    const byLine = line != null ? anchorByLine.get(line) : undefined
    return byLine || slugifyHeading(nodeText(children)) || undefined
  }

  return (
    <div className="markdown-body text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }: CodeProps) => {
            const match = /language-(\w+)/.exec(className || '')
            const text = String(children ?? '').replace(/\n$/, '')
            if (match) {
              return <CodeBlock language={match[1]} code={text} />
            }
            return (
              <code className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[0.85em] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {children}
              </code>
            )
          },
          h2: ({ children, node }) => (
            <h2
              id={headingId(node, children)}
              className="mt-10 mb-4 scroll-mt-24 border-b border-border/70 pb-2 text-xl font-semibold tracking-tight text-foreground"
            >
              {children}
            </h2>
          ),
          h3: ({ children, node }) => (
            <h3
              id={headingId(node, children)}
              className="mt-8 mb-3 scroll-mt-24 text-lg font-semibold tracking-tight text-foreground"
            >
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-4 leading-7 text-muted-foreground">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-4 list-disc space-y-1.5 pl-6 leading-7 text-muted-foreground marker:text-emerald-400">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 list-decimal space-y-1.5 pl-6 leading-7 text-muted-foreground marker:font-mono marker:text-emerald-400">
              {children}
            </ol>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-400 underline decoration-emerald-400/40 underline-offset-4 transition hover:decoration-emerald-400"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-5 border-l-2 border-emerald-500/60 bg-emerald-500/5 px-4 py-1 italic text-muted-foreground">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-5 overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-secondary/70">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-border px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-border/50 px-3 py-2.5 align-top leading-6 text-muted-foreground">
              {children}
            </td>
          ),
          tr: ({ children }) => (
            <tr className="transition hover:bg-secondary/40">{children}</tr>
          ),
          hr: () => <hr className="my-8 border-border/70" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
