import * as React from "react"

import { cn } from "@/lib/utils"

/** Tiny, safe markdown subset for agent answers: headings, bold, inline code, bullet/numbered lists. */
function inline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    out.push(tok.startsWith("**")
      ? <strong key={`${key}-${i++}`} className="font-semibold">{tok.slice(2, -2)}</strong>
      : <code key={`${key}-${i++}`} className="rounded bg-black/10 px-1 font-mono text-[0.9em] dark:bg-white/10">{tok.slice(1, -1)}</code>)
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks: React.ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flush = () => {
    if (!list) return
    const L = list.ordered ? "ol" : "ul"
    blocks.push(<L key={`l${blocks.length}`} className={cn("my-1.5 space-y-1 pl-5", list.ordered ? "list-decimal" : "list-disc")}>
      {list.items.map((it, i) => <li key={i}>{inline(it, `li${blocks.length}-${i}`)}</li>)}</L>)
    list = null
  }
  text.split("\n").forEach((raw, idx) => {
    const line = raw.trimEnd()
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/)
    const num = line.match(/^\s*\d+[.)]\s+(.*)$/)
    if (bullet || num) {
      const ordered = Boolean(num)
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] } }
      list.items.push((bullet ?? num)![1])
      return
    }
    flush()
    const h = line.match(/^#{1,4}\s+(.*)$/)
    if (h) blocks.push(<div key={idx} className="mt-2 mb-1 font-semibold first:mt-0">{inline(h[1], `h${idx}`)}</div>)
    else if (line.trim() === "") blocks.push(<div key={idx} className="h-2" />)
    else blocks.push(<p key={idx}>{inline(line, `p${idx}`)}</p>)
  })
  flush()
  return <div className={cn("leading-relaxed", className)}>{blocks}</div>
}
