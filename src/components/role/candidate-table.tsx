"use client"
import { AlertTriangleIcon, BanIcon, CheckIcon, CircleHelpIcon, EyeOffIcon } from "lucide-react"

import { RecBadge, ScoreRing } from "@/components/app/score"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { db } from "@/lib/data"
import { years } from "@/lib/deck"
import { STAGES, knockoutReason } from "@/lib/format"
import type { Candidate, RedFlag, Scorecard, Stage } from "@/lib/types"
import { cn } from "@/lib/utils"

export function KnockoutBadge({ c }: { c: Candidate }) {
  if (c.knockout_passed === false) {
    return (
      <Tooltip><TooltipTrigger asChild>
        <Badge variant="outline" className="gap-1 border-danger/30 bg-danger/10 text-danger"><BanIcon className="size-3" />Knocked out</Badge>
      </TooltipTrigger><TooltipContent className="max-w-64">{c.knockout_reasons.map(knockoutReason).join(" · ")}</TooltipContent></Tooltip>
    )
  }
  if (c.knockout_passed === true) return <Badge variant="outline" className="gap-1 text-success"><CheckIcon className="size-3" />Passed</Badge>
  return <Badge variant="outline" className="gap-1 text-muted-foreground"><CircleHelpIcon className="size-3" />No rules</Badge>
}

export function CandidateTable({ candidates, scorecards, flags, onOpen }: {
  candidates: Candidate[]; scorecards?: Map<string, Scorecard>; flags?: Map<string, RedFlag[]>
  onOpen: (id: string) => void
}) {
  return (
    <div className="@container overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10 text-center">#</TableHead>
            <TableHead>Candidate</TableHead>
            <TableHead className="w-20 text-center">Score</TableHead>
            <TableHead className="hidden @xl:table-cell">Verdict</TableHead>
            <TableHead className="hidden text-center @3xl:table-cell">Experience</TableHead>
            <TableHead className="hidden @3xl:table-cell">Knockouts</TableHead>
            <TableHead className="hidden @4xl:table-cell">Flags</TableHead>
            <TableHead className="hidden w-[130px] @2xl:table-cell">Stage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {candidates.map((c, i) => {
            const sc = scorecards?.get(c.id)
            const fl = flags?.get(c.id) ?? []
            const high = fl.filter((f) => f.severity !== "low").length
            return (
              <TableRow key={c.id} className="cursor-pointer" onClick={() => onOpen(c.id)}>
                <TableCell className="text-center font-mono text-xs text-muted-foreground">{c.score != null ? i + 1 : "n/a"}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 font-medium">
                    {c.display_name}
                    {fl.length > 0 && <AlertTriangleIcon className={cn("size-3.5 @4xl:hidden", high ? "text-danger" : "text-muted-foreground")} aria-label={`${fl.length} flags`} />}
                  </div>
                  <div className="max-w-56 truncate text-xs text-muted-foreground @3xl:max-w-72">
                    <span className="@3xl:hidden">{c.facts?.years_experience != null ? `${years(c.facts.years_experience)} · ` : ""}</span>
                    {[c.facts?.current_title, c.facts?.location].filter(Boolean).join(" · ")}
                  </div>
                </TableCell>
                <TableCell><ScoreRing score={c.score} size={38} className="mx-auto" /></TableCell>
                <TableCell className="hidden @xl:table-cell"><RecBadge rec={c.recommendation} /></TableCell>
                <TableCell className="hidden text-center text-xs @3xl:table-cell">
                  <div className="font-mono">{years(c.facts?.years_experience)}</div>
                  {sc?.relevant_years != null && <div className="text-muted-foreground">{years(sc.relevant_years)} relevant</div>}
                </TableCell>
                <TableCell className="hidden @3xl:table-cell" onClick={(e) => e.stopPropagation()}><KnockoutBadge c={c} /></TableCell>
                <TableCell className="hidden @4xl:table-cell">
                  {fl.length ? (
                    <span className={cn("flex items-center gap-1 text-xs", high ? "text-danger" : "text-muted-foreground")}>
                      <AlertTriangleIcon className="size-3.5" />{fl.length}
                    </span>
                  ) : <span className="text-xs text-muted-foreground">n/a</span>}
                </TableCell>
                <TableCell className="hidden @2xl:table-cell" onClick={(e) => e.stopPropagation()}>
                  <Select value={c.stage} onValueChange={(v) => db.moveCandidate(c.id, c.job_id, v as Stage)}>
                    <SelectTrigger size="sm" className="h-8 w-[118px]"><SelectValue /></SelectTrigger>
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
