"use client"
import { AlertTriangleIcon, BanIcon, CheckIcon, CircleHelpIcon, EyeOffIcon } from "lucide-react"

import { Dots, RecBadge, ScoreRing } from "@/components/app/score"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { db } from "@/lib/data"
import { STAGES } from "@/lib/format"
import type { Candidate, RedFlag, Rubric, Scorecard, Stage } from "@/lib/types"
import { cn } from "@/lib/utils"

export function KnockoutBadge({ c }: { c: Candidate }) {
  if (c.knockout_passed === false) {
    return (
      <Tooltip><TooltipTrigger asChild>
        <Badge variant="outline" className="gap-1 border-danger/30 bg-danger/10 text-danger"><BanIcon className="size-3" />Knocked out</Badge>
      </TooltipTrigger><TooltipContent className="max-w-64">{c.knockout_reasons.join(" · ")}</TooltipContent></Tooltip>
    )
  }
  if (c.knockout_passed === true) return <Badge variant="outline" className="gap-1 text-success"><CheckIcon className="size-3" />Passed</Badge>
  return <Badge variant="outline" className="gap-1 text-muted-foreground"><CircleHelpIcon className="size-3" />No rules</Badge>
}

export function CandidateTable({ candidates, scorecards, flags, rubric, onOpen }: {
  candidates: Candidate[]; scorecards?: Map<string, Scorecard>; flags?: Map<string, RedFlag[]>; rubric: Rubric | null | undefined
  onOpen: (id: string) => void
}) {
  const musts = rubric?.criteria.filter((c) => c.kind === "must").slice(0, 3) ?? []
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-12 text-center">#</TableHead>
            <TableHead>Candidate</TableHead>
            <TableHead className="w-20 text-center">Score</TableHead>
            <TableHead>Verdict</TableHead>
            {musts.map((m) => <TableHead key={m.id} className="hidden max-w-28 truncate xl:table-cell" title={m.name}>{m.name}</TableHead>)}
            <TableHead className="hidden md:table-cell">Knockouts</TableHead>
            <TableHead className="hidden lg:table-cell">Flags</TableHead>
            <TableHead className="w-36">Stage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {candidates.map((c, i) => {
            const sc = scorecards?.get(c.id)
            const fl = flags?.get(c.id) ?? []
            const high = fl.filter((f) => f.severity !== "low").length
            return (
              <TableRow key={c.id} className="cursor-pointer" onClick={() => onOpen(c.id)}>
                <TableCell className="text-center font-mono text-xs text-muted-foreground">{c.score != null ? i + 1 : "—"}</TableCell>
                <TableCell>
                  <div className="font-medium">{c.display_name}</div>
                  <div className="max-w-64 truncate text-xs text-muted-foreground">
                    {[c.facts?.current_title, c.facts?.years_experience != null ? `${c.facts.years_experience} yrs` : null, c.facts?.location].filter(Boolean).join(" · ")}
                  </div>
                </TableCell>
                <TableCell><ScoreRing score={c.score} size={38} className="mx-auto" /></TableCell>
                <TableCell><RecBadge rec={c.recommendation} /></TableCell>
                {musts.map((m) => {
                  const s = sc?.criteria.find((x) => x.criterion_id === m.id)
                  return <TableCell key={m.id} className="hidden xl:table-cell">{s ? <Dots value={s.score} /> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                })}
                <TableCell className="hidden md:table-cell" onClick={(e) => e.stopPropagation()}><KnockoutBadge c={c} /></TableCell>
                <TableCell className="hidden lg:table-cell">
                  {fl.length ? (
                    <span className={cn("flex items-center gap-1 text-xs", high ? "text-danger" : "text-muted-foreground")}>
                      <AlertTriangleIcon className="size-3.5" />{fl.length}
                    </span>
                  ) : <span className="text-xs text-muted-foreground">—</span>}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Select value={c.stage} onValueChange={(v) => db.moveCandidate(c.id, c.job_id, v as Stage)}>
                    <SelectTrigger size="sm" className="h-8 w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>{STAGES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <div className="flex items-center gap-1.5 border-t bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
        <EyeOffIcon className="size-3.5" />Scores come from blind, redacted CVs. Names are shown here for your convenience only.
      </div>
    </div>
  )
}
