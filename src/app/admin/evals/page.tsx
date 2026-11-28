"use client"
import { CheckIcon, FlaskConicalIcon, Loader2Icon, PlayIcon, XIcon } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Stat } from "@/components/admin/stat"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/agent"
import { type EvalRun, useEvals } from "@/lib/admin"
import { ago, ms } from "@/lib/format"
import { cn } from "@/lib/utils"

const P = (v: number | null | undefined) => (v == null ? "n/a" : `${Math.round(v * 100)}%`)

export default function EvalsPage() {
  const { data, mutate } = useEvals()
  const [running, setRunning] = React.useState(false)
  const [selected, setSelected] = React.useState<string | null>(null)
  const runs = data?.evals ?? []
  const current = runs.find((r) => r.id === selected) ?? runs[0]

  async function run() {
    setRunning(true)
    try {
      const res = await api<EvalRun>("/v1/admin/evals", { method: "POST" })
      toast.success("Eval suite finished", { description: `Band accuracy ${P(res.metrics.band_accuracy)} · knockouts ${P(res.metrics.knockout_accuracy)}` })
      await mutate()
      setSelected(res.id)
    } catch (e) { toast.error(e instanceof Error ? e.message : "Eval failed") } finally { setRunning(false) }
  }

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <CardTitle className="flex items-center gap-2 text-base"><FlaskConicalIcon className="size-4 text-brand" />Screening quality suite</CardTitle>
            <CardDescription className="mt-1">Runs the blind scorer on 15 labelled CVs across three very different roles (customer success, ICU nursing, accounting), each against its own gold rubric, and checks: recommendation band, score range, deterministic knockouts, whether the strongest candidate in each role ranks first, and evidence precision (share of quotes that are truly verbatim before the verifier drops fabrications). Rerun after any model or prompt change to catch regressions.</CardDescription>
          </div>
          <Button onClick={run} disabled={running}>{running ? <Loader2Icon className="size-4 animate-spin" /> : <PlayIcon className="size-4" />}{running ? "Running (~30s)…" : "Run eval suite"}</Button>
        </CardHeader>
        {data?.read_only && <CardContent className="pt-0 text-xs text-muted-foreground">Reviewers can trigger one run every 10 minutes (shared free tier quota). Admins can run any time.</CardContent>}
      </Card>

      {!data ? <Skeleton className="h-64" /> : !current ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">No eval runs yet. Run the suite to get a baseline.</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label="Band accuracy" value={P(current.metrics.band_accuracy)} tone={current.metrics.band_accuracy >= 0.8 ? "good" : "warn"} />
            <Stat label="Score in range" value={P(current.metrics.range_accuracy)} />
            <Stat label="Knockout accuracy" value={P(current.metrics.knockout_accuracy)} tone={current.metrics.knockout_accuracy === 1 ? "good" : "bad"} />
            <Stat label="Evidence precision" value={P(current.metrics.evidence_precision)} hint="before verification" />
            <Stat label="Ranking (top pick)" value={current.metrics.ranking_accuracy != null ? P(current.metrics.ranking_accuracy) : current.metrics.ranking_ok ? "Correct" : "Off"}
                  tone={current.metrics.ranking_ok ? "good" : "bad"} hint={`${current.metrics.roles ?? 1} role(s) · p50 ${ms(current.metrics.p50_latency_ms)} / p95 ${ms(current.metrics.p95_latency_ms)}`} />
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Cases · {current.model} · prompt {current.prompt_version} · {ago(current.started_at)}</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Role</TableHead><TableHead>Case</TableHead><TableHead>Expected</TableHead><TableHead>Got</TableHead><TableHead>Band</TableHead><TableHead>Range</TableHead><TableHead>Knockout</TableHead><TableHead className="text-right">Quotes kept</TableHead><TableHead className="text-right">Latency</TableHead></TableRow></TableHeader>
                <TableBody>
                  {current.results.map((c) => (
                    <TableRow key={`${c.role}-${c.case}`}>
                      <TableCell className="text-xs text-muted-foreground">{c.role_title ?? "n/a"}</TableCell>
                      <TableCell className="font-medium">{c.name ?? c.case}{c.strongest && <Badge variant="outline" className="ml-2 text-[10px]">top pick</Badge>}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{c.expected.min} to {c.expected.max} · {c.expected.bands.join("/")}{!c.expected.knockout && " · knockout fail"}</TableCell>
                      <TableCell className="font-mono text-xs">{c.error ? <span className="text-danger">{c.error}</span> : `${c.score} · ${c.recommendation}`}</TableCell>
                      <TableCell><Ok v={c.band_ok} /></TableCell><TableCell><Ok v={c.range_ok} /></TableCell><TableCell><Ok v={c.knockout_ok} /></TableCell>
                      <TableCell className="text-right font-mono text-xs">{c.quotes_total != null ? `${c.quotes_total - (c.quotes_dropped ?? 0)}/${c.quotes_total}` : "n/a"}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{ms(c.latency_ms)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">History</CardTitle><CardDescription>Compare runs across model and prompt versions</CardDescription></CardHeader>
            <CardContent className="space-y-1.5">
              {runs.map((r) => (
                <button key={r.id} onClick={() => setSelected(r.id)} className={cn("flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50", r.id === current.id && "border-brand bg-brand-soft/30")}>
                  <Badge variant="outline">{r.status}</Badge>
                  <span className="font-mono text-xs">{r.model} · {r.prompt_version}</span>
                  <span className="ml-auto flex gap-4 font-mono text-xs"><span>band {P(r.metrics.band_accuracy)}</span><span>ko {P(r.metrics.knockout_accuracy)}</span><span>evid {P(r.metrics.evidence_precision)}</span><span className="text-muted-foreground">{ago(r.started_at)}</span></span>
                </button>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

function Ok({ v }: { v?: boolean }) {
  if (v == null) return <span className="text-muted-foreground">n/a</span>
  return v ? <CheckIcon className="size-4 text-success" /> : <XIcon className="size-4 text-danger" />
}
