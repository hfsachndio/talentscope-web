"use client"

import { GripVerticalIcon } from "lucide-react"
import * as React from "react"

import { RecBadge, ScoreRing } from "@/components/app/score"
import { db } from "@/lib/data"
import { STAGES } from "@/lib/format"
import type { Candidate, Stage } from "@/lib/types"
import { cn } from "@/lib/utils"

export function PipelineBoard({ candidates, onOpen }: { candidates: Candidate[]; onOpen: (id: string) => void }) {
  const [over, setOver] = React.useState<Stage | null>(null)
  const [optimistic, setOptimistic] = React.useState<Record<string, Stage>>({})
  const stageOf = (c: Candidate) => optimistic[c.id] ?? c.stage

  async function drop(stage: Stage, id: string) {
    const c = candidates.find((x) => x.id === id)
    if (!c || stageOf(c) === stage) return
    setOptimistic((o) => ({ ...o, [id]: stage }))
    try { await db.moveCandidate(id, c.job_id, stage) } finally {
      setOptimistic((o) => { const n = { ...o }; delete n[id]; return n })
    }
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {STAGES.map((s) => {
        const items = candidates.filter((c) => stageOf(c) === s.id).sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
        return (
          <div key={s.id}
               onDragOver={(e) => { e.preventDefault(); setOver(s.id) }}
               onDragLeave={() => setOver((o) => (o === s.id ? null : o))}
               onDrop={(e) => { e.preventDefault(); setOver(null); drop(s.id, e.dataTransfer.getData("text/candidate")) }}
               className={cn("flex min-h-64 flex-col rounded-xl border bg-muted/30 p-2 transition-colors", over === s.id && "border-brand bg-brand-soft/30")}>
            <div className="flex items-center justify-between px-2 py-1.5">
              <div><div className="text-sm font-semibold">{s.label}</div><div className="text-[11px] text-muted-foreground">{s.hint}</div></div>
              <span className="rounded-full bg-background px-2 py-0.5 font-mono text-xs tabular-nums">{items.length}</span>
            </div>
            <div className="mt-1 flex-1 space-y-2">
              {items.map((c) => (
                <div key={c.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/candidate", c.id)} onClick={() => onOpen(c.id)}
                     className="group flex cursor-grab items-center gap-2.5 rounded-lg border bg-card p-2.5 shadow-xs transition hover:border-brand/40 active:cursor-grabbing">
                  <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground/50 group-hover:text-muted-foreground" />
                  <ScoreRing score={c.score} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{c.display_name}</div>
                    <div className="mt-1"><RecBadge rec={c.recommendation} className="h-5 text-[10px]" /></div>
                  </div>
                </div>
              ))}
              {items.length === 0 && <div className="grid h-20 place-items-center rounded-lg border border-dashed text-xs text-muted-foreground">Drop here</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
