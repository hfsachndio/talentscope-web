"use client"
import { BotIcon, BrainIcon, PlusIcon, Trash2Icon, UserIcon } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/app/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { db, useMemories } from "@/lib/data"
import { ago } from "@/lib/format"

const SUGGESTIONS = ["We value candidates who have mentored or trained others", "Prefer people who have worked directly with customers or patients",
                     "Career changers are welcome if the core skills are evidenced", "Time-zone overlap matters more than location"]

export default function MemoryPage() {
  const { data, isLoading } = useMemories()
  const [draft, setDraft] = React.useState("")

  async function add(text: string) {
    if (!text.trim()) return
    try {
      await db.addMemory(text.trim())
      setDraft("")
      toast.success("Saved to hiring memory")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save")
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader title="Hiring memory" subtitle="Long-term preferences the agent applies in every screening — mounted into the Deep Agent as /memories/AGENTS.md." />
      <div className="mx-auto grid max-w-3xl gap-6 p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><BrainIcon className="size-4 text-brand" />Add a preference</CardTitle>
            <CardDescription>The agent can also save these itself when you say something like “remember that…” in chat. Preferences shape summaries and shortlisting but never override evidence or fair-hiring rules.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={(e) => { e.preventDefault(); add(draft) }} className="flex gap-2">
              <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. We value candidates who have mentored others" maxLength={300} />
              <Button type="submit"><PlusIcon className="size-4" />Add</Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => add(s)} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:border-brand/40 hover:text-foreground">+ {s}</button>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="space-y-2">
          {isLoading && <div className="h-14 animate-pulse rounded-lg bg-muted/60" />}
          {data?.length === 0 && <p className="text-center text-sm text-muted-foreground">No preferences yet.</p>}
          {data?.map((m) => (
            <div key={m.id} className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3">
              {m.source === "agent" ? <BotIcon className="size-4 text-brand" /> : <UserIcon className="size-4 text-muted-foreground" />}
              <span className="flex-1 text-sm">{m.content}</span>
              <Badge variant="outline" className="text-[10px]">{m.source === "agent" ? "learned by agent" : "added by you"}</Badge>
              <span className="text-xs text-muted-foreground">{ago(m.created_at)}</span>
              <Button variant="ghost" size="icon" className="size-7" aria-label="Delete" onClick={() => db.deleteMemory(m.id)}><Trash2Icon className="size-3.5" /></Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
