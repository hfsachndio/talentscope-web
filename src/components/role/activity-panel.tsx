"use client"
import { HistoryIcon, PlayIcon, ZapIcon } from "lucide-react"
import useSWR from "swr"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAgentRun, useRefreshOnAgent } from "@/hooks/use-agent-run"
import { agent } from "@/lib/agent"
import { ago, compact, ms, usd } from "@/lib/format"

const STATUS: Record<string, string> = {
  completed: "text-success border-success/30", failed: "text-danger border-danger/30",
  interrupted: "text-[color-mix(in_oklch,var(--warning)_75%,var(--foreground))] border-warning/40", running: "text-brand border-brand/30",
}

export function ActivityPanel({ jobId }: { jobId: string }) {
  const { data, mutate } = useSWR(["job-runs", jobId], () => agent.jobRuns(jobId))
  const { replay } = useAgentRun()
  useRefreshOnAgent(() => mutate())
  const runs = data?.runs ?? []
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b px-4 py-3 text-sm"><HistoryIcon className="size-4 text-brand" /><span className="font-medium">Agent runs for this role</span>
        <span className="text-muted-foreground">— every run is recorded with its full trace; replay any of them in the console.</span></div>
      <Table>
        <TableHeader><TableRow className="hover:bg-transparent">
          <TableHead>Run</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Latency</TableHead>
          <TableHead className="hidden text-right md:table-cell">LLM calls</TableHead><TableHead className="hidden text-right md:table-cell">Tokens</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Est. cost</TableHead><TableHead>When</TableHead><TableHead />
        </TableRow></TableHeader>
        <TableBody>
          {runs.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <div className="font-medium capitalize">{r.kind === "chat" ? "Ask" : r.kind}</div>
                {r.message && <div className="max-w-72 truncate text-xs text-muted-foreground">{r.message}</div>}
              </TableCell>
              <TableCell><span className="flex items-center gap-1.5"><Badge variant="outline" className={STATUS[r.status]}>{r.status}</Badge>{r.fallback_used && <ZapIcon className="size-3.5 text-warning" aria-label="model fallback used" />}</span></TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums">{ms(r.latency_ms)}</TableCell>
              <TableCell className="hidden text-right font-mono text-xs md:table-cell">{r.llm_calls}</TableCell>
              <TableCell className="hidden text-right font-mono text-xs md:table-cell">{compact(r.tokens_in + r.tokens_out)}</TableCell>
              <TableCell className="hidden text-right font-mono text-xs lg:table-cell">{usd(Number(r.cost_usd))}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{ago(r.started_at)}</TableCell>
              <TableCell className="text-right">
                <Button size="sm" variant="ghost" onClick={async () => { const d = await agent.run(r.id); replay(d.events, r.kind) }}><PlayIcon className="size-3.5" />Replay</Button>
              </TableCell>
            </TableRow>
          ))}
          {runs.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">No runs yet.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
  )
}
