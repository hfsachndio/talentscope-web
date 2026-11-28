"use client"

import {
  AlertTriangleIcon, BotIcon, CheckCircle2Icon, ChevronRightIcon, CircleDashedIcon, CircleIcon, CpuIcon,
  Loader2Icon, PanelRightCloseIcon, PanelRightIcon, PictureInPicture2Icon, SquareIcon, TerminalIcon, WrenchIcon, XCircleIcon, ZapIcon,
} from "lucide-react"
import * as React from "react"

import { ApprovalCard } from "@/components/agent/approval-card"
import { Markdown } from "@/components/agent/markdown"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { type TraceNode, useAgentRun } from "@/hooks/use-agent-run"
import { compact, ms } from "@/lib/format"
import { cn } from "@/lib/utils"

const AGENT_COLORS: Record<string, string> = {
  talentscope: "text-teal-300",
  "rubric-builder": "text-sky-300",
  "outreach-writer": "text-violet-300",
  "pool-researcher": "text-emerald-300",
}

export function AgentConsole({ onClose, onPopOut, onDock, onHeaderPointerDown }: {
  onClose?: () => void; onPopOut?: () => void; onDock?: () => void; onHeaderPointerDown?: (e: React.PointerEvent) => void
}) {
  const { view, stop, busy } = useAgentRun()
  const scroller = React.useRef<HTMLDivElement>(null)
  const elapsed = useElapsed(view.status === "running" && !view.label.startsWith("Replay") ? view.startedAt : null)

  React.useEffect(() => {
    const el = scroller.current
    if (el && view.status === "running") el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [view.trace, view.answer, view.todos, view.status])

  return (
    <div className="flex h-full flex-col bg-console text-console-foreground">
      <div onPointerDown={onHeaderPointerDown}
           className={cn("flex h-12 shrink-0 items-center gap-2 border-b border-console-border px-3", !onClose && "pr-12", onHeaderPointerDown && "cursor-move select-none")}>
        <TerminalIcon className="size-4 text-teal-300" />
        <span className="text-sm font-medium">Agent console</span>
        <StatusPill status={view.status} />
        <div className="ml-auto flex items-center gap-1">
          {busy && (
            <Button size="sm" variant="ghost" onClick={stop} className="h-7 gap-1 px-2 text-xs text-console-muted hover:bg-white/5 hover:text-console-foreground">
              <SquareIcon className="size-3" />Stop
            </Button>
          )}
          {onPopOut && (
            <Button size="icon" variant="ghost" onClick={onPopOut} aria-label="Pop out the console" title="Pop out" className="size-7 text-console-muted hover:bg-white/5 hover:text-console-foreground">
              <PictureInPicture2Icon className="size-4" />
            </Button>
          )}
          {onDock && (
            <Button size="icon" variant="ghost" onClick={onDock} aria-label="Dock the console" title="Dock to the side" className="size-7 text-console-muted hover:bg-white/5 hover:text-console-foreground">
              <PanelRightIcon className="size-4" />
            </Button>
          )}
          {onClose && (
            <Button size="icon" variant="ghost" onClick={onClose} aria-label="Hide console" title="Hide" className="size-7 text-console-muted hover:bg-white/5 hover:text-console-foreground">
              <PanelRightCloseIcon className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div ref={scroller} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 py-3 font-mono text-[12px] leading-relaxed">
        {view.status === "idle" ? <IdleState /> : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-console-muted">
              <span className="font-sans text-[13px] font-medium text-console-foreground">{view.label}</span>
              {view.model && <span className="flex items-center gap-1"><CpuIcon className="size-3" />{view.model}</span>}
              {view.promptVersion && <span>prompt {view.promptVersion}</span>}
              {elapsed != null && <span className="tabular-nums">{(elapsed / 1000).toFixed(1)}s</span>}
            </div>

            {view.todos.length > 0 && (
              <Section title="Plan">
                <ul className="space-y-1">
                  {view.todos.map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      {t.status === "completed" ? <CheckCircle2Icon className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                        : t.status === "in_progress" ? <Loader2Icon className="mt-0.5 size-3.5 shrink-0 animate-spin text-teal-300" />
                        : <CircleIcon className="mt-0.5 size-3.5 shrink-0 text-console-muted" />}
                      <span className={cn(t.status === "completed" && "text-console-muted line-through decoration-console-muted/50")}>{t.content}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {view.trace.length > 0 && (
              <Section title="Trace">
                <div className="space-y-1">{view.trace.map((n) => <TraceRow key={n.id} node={n} depth={0} />)}</div>
              </Section>
            )}

            {view.status === "running" && view.trace.length === 0 && view.todos.length === 0 && (
              <div className="flex items-center gap-2 text-console-muted"><Loader2Icon className="size-3.5 animate-spin" />Thinking…</div>
            )}

            {view.interrupt && view.status === "interrupted" && <ApprovalCard key={view.interrupt.runId} />}

            {view.answer && (
              <Section title="Result">
                <div className="rounded-md border border-console-border bg-white/[0.03] p-3 font-sans text-[13px] text-console-foreground">
                  <Markdown text={view.answer} />
                  {view.status === "running" && <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-teal-300" />}
                </div>
              </Section>
            )}

            {view.error && (
              <div className="flex gap-2 rounded-md border border-rose-400/30 bg-rose-400/10 p-3 font-sans text-[13px] text-rose-200">
                <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" /><span>{view.error}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {view.usage && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-console-border px-3 py-2 font-mono text-[11px] text-console-muted">
          <span className="tabular-nums">{ms(view.usage.latency_ms)}</span>
          <span>{view.usage.llm_calls} LLM calls</span>
          <span>{compact(view.usage.tokens_in + view.usage.tokens_out)} tok</span>
          {view.usage.fallback_used && (
            <Tooltip><TooltipTrigger asChild><span className="flex items-center gap-1 text-amber-300"><ZapIcon className="size-3" />fallback</span></TooltipTrigger>
              <TooltipContent>The main model was overloaded, so the harness switched to the fast model automatically.</TooltipContent></Tooltip>
          )}
        </div>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold tracking-widest text-console-muted/80 uppercase">{title}</div>
      {children}
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    idle: ["idle", "bg-console-muted/60"], running: ["running", "bg-teal-300 animate-pulse-dot"],
    interrupted: ["needs approval", "bg-amber-300 animate-pulse-dot"], completed: ["done", "bg-emerald-400"], failed: ["failed", "bg-rose-400"],
  }
  const [label, dot] = map[status] ?? map.idle
  return (
    <span className="flex items-center gap-1.5 rounded-full border border-console-border px-2 py-0.5 text-[10.5px] text-console-muted">
      <span className={cn("size-1.5 rounded-full", dot)} />{label}
    </span>
  )
}

function TraceRow({ node, depth }: { node: TraceNode; depth: number }) {
  const [open, setOpen] = React.useState(node.kind === "agent")
  const icon = node.status === "running" ? <Loader2Icon className="size-3.5 animate-spin text-teal-300" />
    : node.status === "error" ? <XCircleIcon className="size-3.5 text-rose-400" />
    : node.kind === "agent" ? <BotIcon className={cn("size-3.5", AGENT_COLORS[node.name] ?? "text-sky-300")} />
    : <WrenchIcon className="size-3.5 text-console-muted" />
  const dur = node.endedAt ? ms(Math.round(node.endedAt - node.startedAt)) : null
  const hasBody = Boolean(node.detail || node.result || node.children.length || node.notes.length)
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className={cn(depth > 0 && "ml-3 border-l border-console-border pl-3")}>
        <CollapsibleTrigger asChild disabled={!hasBody}>
          <button className="group flex w-full items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-white/[0.04]">
            <ChevronRightIcon className={cn("size-3 shrink-0 text-console-muted transition-transform", open && "rotate-90", !hasBody && "invisible")} />
            {icon}
            {node.kind === "agent"
              ? <span><span className="text-console-muted">task → </span><span className={AGENT_COLORS[node.name] ?? "text-sky-300"}>{node.name.replace(/-/g, " ")}</span></span>
              : <span className="text-console-foreground">{node.name}</span>}
            {depth === 0 && node.kind === "tool" && node.agent !== "talentscope" && <span className="text-console-muted">({node.agent})</span>}
            <span className="ml-auto shrink-0 text-[10.5px] text-console-muted tabular-nums">{dur}</span>
          </button>
        </CollapsibleTrigger>
        {node.notes.length > 0 && (
          <div className="ml-7 space-y-0.5 py-0.5">
            {node.notes.map((n, i) => <div key={i} className="text-[11.5px] text-console-muted"><span className="text-teal-300/80">↳ </span>{n}</div>)}
          </div>
        )}
        <CollapsibleContent>
          <div className="ml-7 space-y-1 py-1">
            {node.kind === "agent" && node.detail && <div className="font-sans text-[12px] text-console-muted italic">“{node.detail}”</div>}
            {node.children.map((c) => <TraceRow key={c.id} node={c} depth={depth + 1} />)}
            {node.kind === "tool" && node.detail && node.detail !== "{}" && <Pre label="args" text={node.detail} />}
            {node.result && <Pre label={node.kind === "agent" ? "returned" : "result"} text={node.result} />}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function Pre({ label, text }: { label: string; text: string }) {
  let pretty = text
  try { pretty = JSON.stringify(JSON.parse(text), null, 1) } catch {  }
  return (
    <div>
      <div className="text-[10px] text-console-muted/70 uppercase">{label}</div>
      <pre className="scrollbar-thin max-h-48 overflow-auto rounded border border-console-border bg-black/25 p-2 text-[11px] whitespace-pre-wrap text-console-muted">{pretty}</pre>
    </div>
  )
}

function IdleState() {
  return (
    <div className="space-y-4 py-2 font-sans">
      <div className="flex items-center gap-2 text-[13px] text-console-foreground"><CircleDashedIcon className="size-4 text-teal-300" />Ready</div>
      <p className="text-[13px] text-console-muted">Every agent run streams here live: the orchestrator&apos;s plan, each subagent it delegates to, every tool call with its arguments and results, and how long it took.</p>
      <div className="space-y-2 text-[12px]">
        {[
          ["Build rubric", "the rubric builder reads the job description and skills, then saves a weighted rubric"],
          ["Screen", "knockouts → blind scoring → evidence check → summary"],
          ["Ask / Draft", "pool researcher, outreach writer (pauses for your approval)"],
        ].map(([a, b]) => (
          <div key={a} className="rounded-md border border-console-border bg-white/[0.03] p-2.5">
            <div className="font-mono text-teal-300">{a}</div>
            <div className="text-console-muted">{b}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function useElapsed(since: number | null) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (!since) return
    const id = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(id)
  }, [since])
  return since ? now - since : null
}
