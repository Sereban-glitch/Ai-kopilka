'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

/**
 * Код-блок с кнопкой «Скопировать» — одна команда из гайда
 * сразу попадает в буфер обмена.
 */
export function CodeBlock({
  language,
  code,
}: {
  language: string
  code: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // буфер обмена недоступен (http/старый браузер) — кнопка просто ничего не делает
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-lg border border-border bg-[#0d1117]">
      <div className="flex items-center justify-between border-b border-border/50 px-4 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
          {language}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="h-2 w-2 rounded-full bg-emerald-500/50" />
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? 'Скопировано' : 'Скопировать код'}
            className={`ml-2 inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] transition ${
              copied
                ? 'border-emerald-500/50 text-emerald-400'
                : 'border-zinc-700/60 text-zinc-400 hover:border-emerald-500/50 hover:text-emerald-300'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" />
                <span>скопировано</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>копировать</span>
              </>
            )}
          </button>
        </div>
      </div>
      <SyntaxHighlighter
        language={language}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          background: 'transparent',
          fontSize: '13px',
          padding: '16px',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}
