"use client"
import { CrownIcon, MessageSquareQuoteIcon } from "lucide-react"
import * as React from "react"

import { Dots, RecBadge, ScoreRing } from "@/components/app/score"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { KIND_LABEL } from "@/lib/format"
import type { Candidate, Rubric, Scorecard } from "@/lib/types"
import { cn } from "@/lib/utils"

export function CompareView({ candidates, scorecards, rubric }: { candidates: Candidate[]; scorecards?: Map<string, Scorecard>; rubric: Rubric | null | undefined }) {
  const screened = candidates.filter((c) => scorecards?.has(c.id))
  const [chosen, setPicked] = React.useState<string[] | null>(null)
  const picked = chosen ?? screened.slice(0, 3).map((c) => c.id)
  if (!rubric || screened.length < 2) {
    return <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Screen at least two candidates to compare them side by side.</div>
  }
  const cols = picked.map((id) => screened.find((c) => c.id === id)).filter(Boolean) as Candidate[]
  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : picked.length >= 4 ? picked : [...picked, id])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {screened.map((c) => (
          <button key={c.id} onClick={() => toggle(c.id)}
                  className={cn("rounded-full border px-3 py-1 text-sm transition-colors", picked.includes(c.id) ? "border-brand bg-brand-soft text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {c.display_name} <span className="font-mono text-xs">{Math.round(c.score ?? 0)}</span>
          </button>
        ))}
        <span className="self-center text-xs text-muted-foreground">up to 4</span>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b">
              <th className="w-[30%] p-3 text-left font-medium text-muted-foreground">Criterion</th>
              {cols.map((c, i) => (
                <th key={c.id} className="p-3 text-left font-normal">
                  <div className="flex items-center gap-2.5">
                    <ScoreRing score={c.score} size={40} />
                    <div>
                      <div className="flex items-center gap-1 font-medium">{i === 0 && cols.length > 1 && c.score === Math.max(...cols.map((x) => x.score ?? 0)) && <CrownIcon className="size-3.5 text-warning" />}{c.display_name}</div>
                      <RecBadge rec={c.recommendation} className="mt-1 h-5 text-[10px]" />
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rubric.criteria.map((cr) => {
              const vals = cols.map((c) => scorecards!.get(c.id)?.criteria.find((x) => x.criterion_id === cr.id))
              const best = Math.max(...vals.map((v) => v?.score ?? 0))
              return (
                <tr key={cr.id} className="border-b last:border-0">
                  <td className="p-3 align-top">
                    <div className="font-medium">{cr.name}</div>
                    <Badge variant="outline" className="mt-1 text-[10px]">{KIND_LABEL[cr.kind]} · w{cr.weight}</Badge>
                  </td>
                  {vals.map((v, i) => (
                    <td key={i} className={cn("p-3 align-top", cr.kind !== "red_flag" && v && v.score === best && best > 0 && cols.length > 1 && "bg-success/6")}>
                      <div className="flex items-center gap-2"><Dots value={v?.score ?? 0} /><span className="font-mono text-xs">{v?.score ?? 0}</span></div>
                      {v?.evidence?.[0] && (
                        <Tooltip><TooltipTrigger asChild>
                          <p className="mt-1.5 line-clamp-2 cursor-help text-xs text-muted-foreground"><MessageSquareQuoteIcon className="mr-1 inline size-3 text-brand" />{v.evidence[0]}</p>
                        </TooltipTrigger><TooltipContent className="max-w-80">{v.rationale}</TooltipContent></Tooltip>
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
            <tr className="bg-muted/30">
              <td className="p-3 font-medium">Gaps to probe</td>
              {cols.map((c) => <td key={c.id} className="p-3 align-top text-xs text-muted-foreground">{scorecards!.get(c.id)?.gaps.slice(0, 2).join(" · ") || "—"}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
