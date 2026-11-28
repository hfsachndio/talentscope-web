"use client"
import { ZapIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAdminRuns } from "@/lib/admin"
import { ago, compact, ms, usd } from "@/lib/format"

const STATUS_TONE: Record<string, string> = {
  completed: "text-success border-success/30", failed: "text-danger border-danger/30",
  interrupted: "border-warning/40 text-[color-mix(in_oklch,var(--warning)_75%,var(--foreground))]", running: "text-brand border-brand/30",
}

export default function RunExplorer() {
  const [status, setStatus] = React.useState("all")
  const [kind, setKind] = React.useState("all")
  const { data } = useAdminRuns(status === "all" ? undefined : status, kind === "all" ? undefined : kind)
  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger size="sm" className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{["all", "completed", "failed", "interrupted", "running"].map((s) => <SelectItem key={s} value={s}>{s === "all" ? "All statuses" : s}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger size="sm" className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{["all", "rubric", "screen", "chat", "resume"].map((s) => <SelectItem key={s} value={s}>{s === "all" ? "All workflows" : s}</SelectItem>)}</SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">Auto-refreshes every 15s · click a run to inspect its trace</span>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        {!data ? <Skeleton className="m-4 h-64" /> : (
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent">
              <TableHead>Workflow</TableHead><TableHead>Status</TableHead><TableHead>Owner</TableHead><TableHead className="hidden md:table-cell">Model</TableHead>
              <TableHead className="text-right">Latency</TableHead><TableHead className="hidden text-right lg:table-cell">LLM calls</TableHead>
              <TableHead className="hidden text-right lg:table-cell">Tokens</TableHead><TableHead className="hidden text-right xl:table-cell">Est. cost</TableHead><TableHead>Started</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {data.runs.map((r) => (
                <TableRow key={r.id} className="cursor-pointer">
                  <TableCell><Link href={`/admin/runs/${r.id}`} className="block"><div className="font-medium capitalize">{r.kind}</div><div className="max-w-56 truncate text-xs text-muted-foreground">{r.job_title}</div></Link></TableCell>
                  <TableCell><span className="flex items-center gap-1.5"><Badge variant="outline" className={STATUS_TONE[r.status]}>{r.status}</Badge>{r.fallback_used && <ZapIcon className="size-3.5 text-warning" />}</span>{r.error && <div className="mt-1 max-w-56 truncate text-[11px] text-danger">{r.error}</div>}</TableCell>
                  <TableCell className="text-xs">{r.mine ? <Badge variant="secondary">you</Badge> : <span className="font-mono text-muted-foreground">{r.owner}</span>}</TableCell>
                  <TableCell className="hidden font-mono text-xs md:table-cell">{r.model}<span className="text-muted-foreground"> · {r.prompt_version}</span></TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">{ms(r.latency_ms)}</TableCell>
                  <TableCell className="hidden text-right font-mono text-xs lg:table-cell">{r.llm_calls}</TableCell>
                  <TableCell className="hidden text-right font-mono text-xs lg:table-cell">{compact(r.tokens_in + r.tokens_out)}</TableCell>
                  <TableCell className="hidden text-right font-mono text-xs xl:table-cell">{usd(Number(r.cost_usd))}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{ago(r.started_at)}</TableCell>
                </TableRow>
              ))}
              {data.runs.length === 0 && <TableRow><TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">No runs match.</TableCell></TableRow>}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
