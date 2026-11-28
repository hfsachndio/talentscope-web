"use client"
import { ArrowLeftIcon, LockIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { AgentConsole } from "@/components/agent/agent-console"
import { Stat } from "@/components/admin/stat"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AgentRunProvider, useAgentRun } from "@/hooks/use-agent-run"
import { useAdminRun } from "@/lib/admin"
import { compact, ms } from "@/lib/format"

export function RunDetail({ id }: { id: string }) {
  return <AgentRunProvider jobId={`admin-${id}`}><Inner id={id} /></AgentRunProvider>
}

function Inner({ id }: { id: string }) {
  const { data, error } = useAdminRun(id)
  const { replay } = useAgentRun()
  React.useEffect(() => { if (data) replay(data.events, String(data.run.kind)) }, [data, replay])
  if (error) return <div className="p-6 text-sm text-danger">{error.message}</div>
  if (!data) return <div className="p-6"><Skeleton className="h-96" /></div>
  const r = data.run
  const timeline = data.events.filter((e) => e.type === "tool_end" || e.type === "agent_end").length
  return (
    <div className="grid gap-6 p-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2"><Link href="/admin/runs"><ArrowLeftIcon className="size-4" />All runs</Link></Button>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold capitalize">{String(r.kind)} run</h2>
          <Badge variant="outline">{String(r.status)}</Badge>
          <span className="font-mono text-xs text-muted-foreground">{id}</span>
        </div>
        {!r.mine && !r.owner_id && <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground"><LockIcon className="size-4" />Another user&apos;s run — arguments, results and candidate data are hidden in the reviewer view. The trace shape, timings and usage are shown.</div>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Latency" value={ms(r.latency_ms as number)} />
          <Stat label="LLM calls" value={String(r.llm_calls)} hint={`${timeline} tool/sub-agent steps`} />
          <Stat label="Tokens" value={compact((r.tokens_in as number) + (r.tokens_out as number))} hint={`${compact(r.tokens_in as number)} in · ${compact(r.tokens_out as number)} out`} />
          <Stat label="Model" value={String(r.model ?? "—").replace("gemini-", "")} hint={r.fallback_used ? "fallback model used" : "no fallback needed"} />
        </div>
        {r.error ? <pre className="overflow-auto rounded-lg border border-danger/30 bg-danger/8 p-3 text-xs whitespace-pre-wrap text-danger">{String(r.error)}</pre> : null}
        <div className="rounded-xl border bg-card p-4 text-sm">
          <div className="mb-2 font-medium">Raw events ({data.events.length})</div>
          <pre className="max-h-[480px] max-w-full overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px]">{data.events.map((e) => JSON.stringify(e)).join("\n")}</pre>
        </div>
      </div>
      <div className="h-[calc(100dvh-14rem)] min-h-[520px] overflow-hidden rounded-xl border border-console-border"><AgentConsole /></div>
    </div>
  )
}
