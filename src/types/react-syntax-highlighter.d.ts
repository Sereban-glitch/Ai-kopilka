// Локальные типы для react-syntax-highlighter (пакет не поставляет свои)
declare module 'react-syntax-highlighter' {
  import type { ComponentType } from 'react'

  export interface SyntaxHighlighterProps {
    language?: string
    style?: Record<string, unknown>
    customStyle?: React.CSSProperties
    children?: React.ReactNode
    [key: string]: unknown
  }

  export const Prism: ComponentType<SyntaxHighlighterProps>
  export const Light: ComponentType<SyntaxHighlighterProps>
  export const SyntaxHighlighter: ComponentType<SyntaxHighlighterProps>
}

declare module 'react-syntax-highlighter/dist/esm/styles/prism' {
  export const vscDarkPlus: Record<string, unknown>
  export const oneDark: Record<string, unknown>
}
