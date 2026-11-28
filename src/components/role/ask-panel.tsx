"use client"
import { BotIcon, Loader2Icon, RotateCcwIcon, SendIcon, UserIcon } from "lucide-react"
import * as React from "react"

import { Markdown } from "@/components/agent/markdown"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useAgentRun } from "@/hooks/use-agent-run"
import { cn } from "@/lib/utils"

const PROMPTS = [
  "Who has the strongest evidence for our most important must-have? Quote it.",
  "Compare the top two candidates and tell me who to interview first.",
  "Which candidates have led or trained other people?",
  "Remember that we value candidates who have mentored others.",
  "Draft rejection emails for everyone who failed knockouts.",
]

export function AskPanel() {
  const { chat, start, busy, resetChat } = useAgentRun()
  const [draft, setDraft] = React.useState("")
  const end = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }) }, [chat])

  const send = (text: string) => {
    if (!text.trim() || busy) return
    start("chat", text.trim())
    setDraft("")
  }

  return (
    <div className="flex h-[calc(100dvh-15rem)] min-h-[420px] flex-col rounded-xl border bg-card">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {chat.length === 0 ? (
          <div className="mx-auto max-w-lg py-6 text-center">
            <div className="mx-auto mb-3 grid size-10 place-items-center rounded-xl bg-brand-soft text-brand"><BotIcon className="size-5" /></div>
            <div className="font-medium">Ask about this candidate pool</div>
            <p className="mt-1 text-sm text-muted-foreground">The agent plans, searches every CV (semantic + keyword), delegates to sub-agents and answers with evidence. Conversation memory is kept per role.</p>
            <div className="mt-5 grid gap-2 text-left">
              {PROMPTS.map((p) => (
                <button key={p} onClick={() => send(p)} disabled={busy}
                        className="rounded-lg border px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-brand/40 hover:text-foreground disabled:opacity-50">{p}</button>
              ))}
            </div>
          </div>
        ) : chat.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
            <div className={cn("grid size-7 shrink-0 place-items-center rounded-full", m.role === "user" ? "bg-muted" : "bg-brand-soft text-brand")}>
              {m.role === "user" ? <UserIcon className="size-3.5" /> : <BotIcon className="size-3.5" />}
            </div>
            <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed", m.role === "user" && "whitespace-pre-wrap",
                               m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/60")}>
              {m.role === "assistant" && m.text ? <Markdown text={m.text} /> : m.text || (m.pending ? <span className="flex items-center gap-2 text-muted-foreground"><Loader2Icon className="size-3.5 animate-spin" />Working — watch the console</span> : "")}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(draft) }} className="flex items-end gap-2 border-t p-3">
        {chat.length > 0 && <Button type="button" variant="ghost" size="icon" title="New conversation" onClick={resetChat} disabled={busy}><RotateCcwIcon className="size-4" /></Button>}
        <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={4000}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft) } }}
                  placeholder="Ask about candidates, request emails or interview kits…" className="max-h-40 min-h-10 resize-none" />
        <Button type="submit" size="icon" disabled={busy || !draft.trim()} aria-label="Send">{busy ? <Loader2Icon className="size-4 animate-spin" /> : <SendIcon className="size-4" />}</Button>
      </form>
    </div>
  )
}
