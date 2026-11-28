"use client"
import { GaugeIcon } from "lucide-react"
import useSWR from "swr"

import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { agent } from "@/lib/agent"
import { compact, ms, usd } from "@/lib/format"

export function UsageMeter() {
  const { data } = useSWR("usage", () => agent.usage(), { refreshInterval: 30_000 })
  if (!data) return <div className="h-12 animate-pulse rounded-lg bg-muted/60" />
  const pct = data.limit ? Math.min(100, (data.used / data.limit) * 100) : 0
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="rounded-lg border bg-background/60 p-3 text-xs">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium"><GaugeIcon className="size-3.5 text-brand" />Agent runs today</span>
            <span className="font-mono tabular-nums">{data.used}{data.limit ? `/${data.limit}` : ""}</span>
          </div>
          {data.limit ? <Progress value={pct} className="h-1.5" /> : <div className="text-muted-foreground">Admin · unlimited</div>}
          <div className="mt-1.5 flex justify-between text-muted-foreground">
            <span>{compact(data.tokens_24h)} tokens</span><span>{usd(data.cost_24h)} est.</span>
          </div>
        </div>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-56">
        Rolling 24h usage. Avg run {ms(data.avg_latency_ms)}. Cost is estimated at Gemini paid-tier list price — this demo runs on the free tier ($0).
      </TooltipContent>
    </Tooltip>
  )
}
