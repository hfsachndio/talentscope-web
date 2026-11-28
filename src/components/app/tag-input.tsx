"use client"
import { XIcon } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

export function TagInput({ value, onChange, placeholder, id }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; id?: string }) {
  const [draft, setDraft] = React.useState("")
  const add = () => {
    const parts = draft.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
    if (parts.length) onChange(Array.from(new Set([...value, ...parts])))
    setDraft("")
  }
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border bg-transparent px-2 py-1.5 focus-within:ring-[3px] focus-within:ring-ring/50">
      {value.map((t) => (
        <Badge key={t} variant="secondary" className="gap-1">
          {t}
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><XIcon className="size-3" /></button>
        </Badge>
      ))}
      <Input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={value.length ? "" : placeholder}
             onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add() } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1)) }}
             onBlur={add} className="h-6 min-w-24 flex-1 border-0 p-0 shadow-none focus-visible:ring-0" />
    </div>
  )
}
