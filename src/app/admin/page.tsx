"use client"
import { CheckCircle2Icon, DatabaseIcon, FlaskConicalIcon, WrenchIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { Stat } from "@/components/admin/stat"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useOverview } from "@/lib/admin"
import { compact, ms } from "@/lib/format"

const AXIS = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "0%")

function ChartTip({ active, payload, label, fmt }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; fmt?: (v: number) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-medium">{label}</div>
      {payload.map((p) => <div key={p.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: p.color }} /><span className="text-muted-foreground">{p.name}</span><span className="ml-auto font-mono">{fmt ? fmt(p.value) : p.value}</span></div>)}
    </div>
  )
}

export default function AdminHealth() {
  const [days, setDays] = React.useState(14)
  const { data, error } = useOverview(days)
  if (error) return <div className="p-6 text-sm text-danger">{error.message}</div>
  if (!data) return <div className="grid gap-4 p-6 md:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
  const t = data.totals
  const daily = data.daily.map((d) => ({ ...d, day: new Date(d.day).toLocaleDateString(undefined, { month: "short", day: "numeric" }), ok: d.runs - d.failed }))
  const failRate = t.runs ? t.failed / t.runs : 0

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">Agent runs across all users (evals excluded).</div>
        <ToggleGroup type="single" value={String(days)} onValueChange={(v) => v && setDays(Number(v))} variant="outline" size="sm">
          {[["1", "24h"], ["7", "7d"], ["14", "14d"], ["30", "30d"]].map(([v, l]) => <ToggleGroupItem key={v} value={v} className="px-3">{l}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Agent runs" value={compact(t.runs)} hint={`${t.awaiting_approval} awaiting approval`} />
        <Stat label="Failure rate" value={pct(t.failed, t.runs)} hint={`${t.failed} failed runs`} tone={failRate > 0.1 ? "bad" : failRate > 0.03 ? "warn" : "good"} />
        <Stat label="Latency p50 / p95" value={<>{ms(t.p50)} <span className="text-base text-muted-foreground">/ {ms(t.p95)}</span></>} hint={`${t.avg_llm_calls.toFixed(1)} LLM calls per run`} />
        <Stat label="Model fallback rate" value={pct(t.fallbacks, t.runs)} hint="main → fallback model on overload" tone={t.fallbacks / Math.max(1, t.runs) > 0.25 ? "warn" : undefined} />
        <Stat label="Tokens" value={compact(t.tokens)} hint={`${t.avg_llm_calls.toFixed(1)} model calls per run`} />
        <Stat label="Users" value={data.people.users} hint={`${data.people.guests} guests · ${data.people.new_24h} new in 24h`} />
        <Stat label="Last eval · band accuracy" value={data.last_eval ? `${Math.round(data.last_eval.metrics.band_accuracy * 100)}%` : "n/a"}
              hint={data.last_eval ? <Link href="/admin/evals" className="text-brand hover:underline">knockouts {Math.round(data.last_eval.metrics.knockout_accuracy * 100)}% · view suite</Link> : <Link href="/admin/evals" className="text-brand hover:underline">Run the eval suite</Link>} />
        <Stat label="Schema" value={data.migrations.latest ?? "n/a"} hint={data.migrations.pending.length ? `${data.migrations.pending.length} pending migration(s)` : "all migrations applied"} tone={data.migrations.pending.length ? "warn" : undefined} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Runs per day</CardTitle><CardDescription>Completed vs failed</CardDescription></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <BarChart data={daily} barGap={2}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" {...AXIS} /><YAxis allowDecimals={false} width={28} {...AXIS} />
                <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.4 }} content={<ChartTip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="ok" name="Completed" stackId="a" fill="var(--chart-1)" maxBarSize={28} />
                <Bar dataKey="failed" name="Failed" stackId="a" fill="var(--chart-4)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Latency</CardTitle><CardDescription>Daily p50 and p95 run duration</CardDescription></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <LineChart data={daily}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" {...AXIS} /><YAxis width={44} tickFormatter={(v) => `${Math.round(v / 1000)}s`} {...AXIS} />
                <Tooltip content={<ChartTip fmt={(v) => ms(v)} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="p50" name="p50" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="p95" name="p95" stroke="var(--chart-5)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><WrenchIcon className="size-4" />Tool reliability</CardTitle><CardDescription>Calls and error rate per custom tool</CardDescription></CardHeader>
          <CardContent className="space-y-2.5">
            {data.tools.length === 0 && <p className="text-sm text-muted-foreground">No tool calls in this window.</p>}
            {data.tools.map((tl) => {
              const max = Math.max(...data.tools.map((x) => x.calls))
              return (
                <div key={tl.name} className="grid grid-cols-[180px_1fr_90px] items-center gap-3 text-sm">
                  <span className="truncate font-mono text-xs">{tl.name}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-chart-1" style={{ width: `${(tl.calls / max) * 100}%` }} /></span>
                  <span className="text-right text-xs tabular-nums">{tl.calls} · <span className={tl.errors ? "text-danger" : "text-muted-foreground"}>{pct(tl.errors, tl.calls)} err</span></span>
                </div>
              )
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">By workflow</CardTitle><CardDescription>Run type, volume and average latency</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {data.by_kind.map((k) => (
              <div key={k.kind} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                <span className="capitalize">{k.kind === "chat" ? "ask / chat" : k.kind}</span>
                <span className="flex items-center gap-2 font-mono text-xs"><span>{k.runs} runs</span><span className="text-muted-foreground">{ms(k.avg_latency)}</span>{k.failed > 0 && <Badge variant="outline" className="text-danger">{k.failed} failed</Badge>}</span>
              </div>
            ))}
            <div className="mt-4 space-y-1.5 border-t pt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5"><DatabaseIcon className="size-3.5" />Migrations applied: {data.migrations.applied.join(", ") || "n/a"}</div>
              <div className="flex items-center gap-1.5"><CheckCircle2Icon className="size-3.5 text-success" />LangGraph checkpoints in Supabase Postgres</div>
              <div className="flex items-center gap-1.5"><FlaskConicalIcon className="size-3.5" />Prompt and model changes are recorded in the audit log</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
