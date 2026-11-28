"use client"

import * as React from "react"
import { toast } from "sonner"
import { mutate as mutateGlobal } from "swr"

import { agent, ApiError } from "@/lib/agent"
import type { ActionRequest, AgentEvent, Decision, Todo } from "@/lib/types"

/** A node in the console timeline: a sub-agent (with nested tools) or a tool call. */
export interface TraceNode {
  id: string
  kind: "agent" | "tool"
  name: string
  agent: string
  status: "running" | "ok" | "error"
  detail?: string
  result?: string
  startedAt: number
  endedAt?: number
  children: TraceNode[]
  notes: string[]
}

export type RunKind = "rubric" | "screen" | "chat"
export type RunStatus = "idle" | "running" | "interrupted" | "completed" | "failed"

export interface RunView {
  runId: string | null
  threadId: string | null
  kind: RunKind | "resume" | null
  label: string
  status: RunStatus
  model?: string
  promptVersion?: string
  todos: Todo[]
  trace: TraceNode[]
  answer: string
  interrupt: { runId: string; requests: ActionRequest[] } | null
  usage: { latency_ms: number; llm_calls: number; tokens_in: number; tokens_out: number; cost_usd: number; fallback_used: boolean; models: string[] } | null
  error: string | null
  startedAt: number | null
}

export interface ChatMessage { role: "user" | "assistant"; text: string; runId?: string; pending?: boolean }

export const EMPTY: RunView = {
  runId: null, threadId: null, kind: null, label: "", status: "idle", todos: [], trace: [], answer: "",
  interrupt: null, usage: null, error: null, startedAt: null,
}

export function reduce(view: RunView, e: AgentEvent): RunView {
  const now = e.t * 1000
  switch (e.type) {
    case "run":
      return { ...view, runId: e.run_id, threadId: e.thread_id, model: e.model, promptVersion: e.prompt_version }
    case "todos":
      return e.agent === "talentscope" || view.todos.length === 0 ? { ...view, todos: e.todos } : view
    case "agent_start":
      return {
        ...view,
        trace: [...view.trace, { id: e.tool_call_id, kind: "agent", name: e.name, agent: e.name, status: "running",
                                 detail: e.task, startedAt: now, children: [], notes: [] }],
      }
    case "agent_end":
      return { ...view, trace: view.trace.map((n) => n.id === e.tool_call_id
        ? { ...n, status: e.ok ? "ok" : "error", result: e.result, endedAt: now } : n) }
    case "tool_start": {
      const node: TraceNode = { id: e.tool_call_id, kind: "tool", name: e.name, agent: e.agent, status: "running",
                                detail: e.args, startedAt: now, children: [], notes: [] }
      const parent = [...view.trace].reverse().find((n) => n.kind === "agent" && n.name === e.agent && n.status === "running")
      if (parent) return { ...view, trace: view.trace.map((n) => n === parent ? { ...n, children: [...n.children, node] } : n) }
      return { ...view, trace: [...view.trace, node] }
    }
    case "tool_end": {
      const close = (n: TraceNode): TraceNode => n.id === e.tool_call_id
        ? { ...n, status: e.ok ? "ok" : "error", result: e.result, endedAt: now }
        : { ...n, children: n.children.map(close) }
      return { ...view, trace: view.trace.map(close) }
    }
    case "progress": {
      const note = describeProgress(e)
      if (!note) return view
      // attach to the most recent running tool (any depth)
      const attach = (nodes: TraceNode[]): [TraceNode[], boolean] => {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i]
          const [kids, done] = attach(n.children)
          if (done) return [nodes.map((x, j) => j === i ? { ...n, children: kids } : x), true]
          if (n.kind === "tool" && n.status === "running") {
            return [nodes.map((x, j) => j === i ? { ...n, notes: [...n.notes, note] } : x), true]
          }
        }
        return [nodes, false]
      }
      const [trace, ok] = attach(view.trace)
      return ok ? { ...view, trace } : view
    }
    case "token":
      return { ...view, answer: view.answer + e.text }
    case "interrupt":
      return { ...view, status: "interrupted", interrupt: { runId: e.run_id, requests: e.action_requests } }
    case "error":
      return { ...view, error: e.message }
    case "done":
      return {
        ...view,
        status: e.status === "interrupted" ? "interrupted" : e.status,
        answer: e.final || view.answer,
        usage: { latency_ms: e.latency_ms, llm_calls: e.llm_calls, tokens_in: e.tokens_in, tokens_out: e.tokens_out,
                 cost_usd: e.cost_usd, fallback_used: e.fallback_used, models: e.models },
        trace: view.trace.map(function seal(n): TraceNode {
          return { ...n, status: n.status === "running" ? (e.status === "failed" ? "error" : "ok") : n.status,
                   children: n.children.map(seal) }
        }),
      }
  }
}

function describeProgress(e: Extract<AgentEvent, { type: "progress" }>): string | null {
  const d = e as Record<string, unknown>
  switch (d.event) {
    case "scoring":
      return d.status === "done"
        ? `${d.candidate} scored ${d.score} · ${String(d.recommendation).replace("_", " ")}${Number(d.quotes_dropped) ? ` · ${d.quotes_dropped} unverifiable quote(s) rejected` : ""}`
        : `${d.candidate} — blind scoring…`
    case "knockouts": return `${d.passed} passed · ${d.failed} failed hard requirements`
    case "rubric_saved": return `Rubric v${d.version} saved (${d.count} criteria)`
    case "moved": return `${d.candidate} → ${d.stage}`
    case "pool_search": return `“${d.query}” → ${d.hits} candidates`
    case "email_saved": return `${String(d.kind)} email for ${d.candidate} approved & saved`
    case "memory_saved": return `Remembered: ${d.preference}`
    default: return null
  }
}

const LABELS: Record<string, string> = { rubric: "Build rubric", screen: "Screen candidates", chat: "Ask TalentScope", resume: "Resume after approval" }

interface Ctx {
  view: RunView
  history: RunView[]
  chat: ChatMessage[]
  busy: boolean
  start: (kind: RunKind, message?: string, opts?: { label?: string; display?: string }) => Promise<void>
  decide: (decisions: Decision[]) => Promise<void>
  stop: () => void
  onFinished: (fn: () => void) => () => void
  resetChat: () => void
  replay: (events: AgentEvent[], label: string) => void
}

const AgentRunContext = React.createContext<Ctx | null>(null)

export function AgentRunProvider({ jobId, children }: { jobId: string; children: React.ReactNode }) {
  const [view, setView] = React.useState<RunView>(EMPTY)
  const [history, setHistory] = React.useState<RunView[]>([])
  const [chat, setChat] = React.useState<ChatMessage[]>([])
  const listeners = React.useRef(new Set<() => void>())
  const abort = React.useRef<AbortController | null>(null)
  const threadKey = `ts:thread:${jobId}`

  const notify = React.useCallback(() => listeners.current.forEach((fn) => fn()), [])

  const consume = React.useCallback(async (kind: RunView["kind"], label: string,
                                           runner: (cb: (e: AgentEvent) => void, s: AbortSignal) => Promise<void>,
                                           chatTurn: boolean) => {
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    let local: RunView = { ...EMPTY, kind, label, status: "running", startedAt: Date.now() }
    setView(local)
    let lastNotify = 0
    let toasted = false
    try {
      await runner((e) => {
        local = reduce(local, e)
        setView(local)
        if (chatTurn && (e.type === "token" || e.type === "done")) {
          const paused = e.type === "done" && e.status === "interrupted"
          setChat((c) => {
            const copy = [...c]
            const last = copy[copy.length - 1]
            if (last?.role === "assistant" && last.pending) {
              copy[copy.length - 1] = { ...last, runId: local.runId ?? undefined, pending: e.type !== "done",
                                        text: paused ? "⏸ Draft ready — review and approve it in the agent console." : local.answer }
            }
            return copy
          })
        }
        // the answer after an approval belongs in the conversation too
        if (kind === "resume" && e.type === "done" && local.answer) {
          setChat((c) => (c.length ? [...c, { role: "assistant", text: local.answer, runId: local.runId ?? undefined }] : c))
        }
        // refresh data views as tools finish (throttled), so the board updates live
        if (e.type === "tool_end" && Date.now() - lastNotify > 1200) {
          lastNotify = Date.now()
          notify()
        }
      }, ctrl.signal)
    } catch (err) {
      if (ctrl.signal.aborted) {
        local = { ...local, status: "failed", error: "Stopped." }
      } else {
        const msg = err instanceof ApiError ? err.message : "Connection to the agent was lost."
        local = { ...local, status: "failed", error: msg }
        toast.error(msg)
        toasted = true
      }
      setView(local)
      if (chatTurn) setChat((c) => c.map((m) => m.pending ? { ...m, pending: false, text: m.text || `⚠ ${local.error}` } : m))
    } finally {
      if (local.threadId && kind === "chat") localStorage.setItem(threadKey, local.threadId)
      if (local.status === "running") local = { ...local, status: local.error ? "failed" : "completed" }
      setView(local)
      setHistory((h) => [local, ...h].slice(0, 12))
      notify()
      void mutateGlobal("usage")
      if (local.status === "completed" && kind !== "chat") toast.success(`${label} finished`)
      if (local.status === "failed" && !toasted && !ctrl.signal.aborted) toast.error(local.error || `${label} failed`)
      if (local.status === "interrupted") toast.message("Waiting for your approval", { description: "Review the draft in the agent console." })
    }
  }, [notify, threadKey])

  const start = React.useCallback(async (kind: RunKind, message?: string, opts?: { label?: string; display?: string }) => {
    const label = opts?.label ?? LABELS[kind]
    const isChat = kind === "chat"
    if (isChat && message) setChat((c) => [...c, { role: "user", text: opts?.display ?? message }, { role: "assistant", text: "", pending: true }])
    const thread = isChat ? localStorage.getItem(threadKey) ?? undefined : undefined
    await consume(kind, label, (cb, s) => agent.startRun(jobId, { kind, message, thread_id: thread }, cb, s), isChat)
  }, [consume, jobId, threadKey])

  const decide = React.useCallback(async (decisions: Decision[]) => {
    const runId = view.interrupt?.runId
    if (!runId) return
    await consume("resume", LABELS.resume, (cb, s) => agent.resume(runId, decisions, cb, s), false)
  }, [consume, view.interrupt])

  const stop = React.useCallback(() => abort.current?.abort(), [])
  const onFinished = React.useCallback((fn: () => void) => {
    listeners.current.add(fn)
    return () => { listeners.current.delete(fn) }
  }, [])
  const resetChat = React.useCallback(() => {
    localStorage.removeItem(threadKey)
    setChat([])
  }, [threadKey])

  const replay = React.useCallback((events: AgentEvent[], label: string) => {
    let v: RunView = { ...EMPTY, kind: null, label: `Replay · ${label}`, status: "running", startedAt: events[0] ? events[0].t * 1000 : Date.now() }
    for (const e of events) v = reduce(v, e)
    if (v.status === "running") v = { ...v, status: "completed" }
    setView(v)
  }, [])

  React.useEffect(() => () => abort.current?.abort(), [])

  const value = React.useMemo<Ctx>(() => ({
    view, history, chat, busy: view.status === "running" && !view.label.startsWith("Replay"), start, decide, stop, onFinished, resetChat, replay,
  }), [view, history, chat, start, decide, stop, onFinished, resetChat, replay])

  return <AgentRunContext.Provider value={value}>{children}</AgentRunContext.Provider>
}

export function useAgentRun() {
  const ctx = React.useContext(AgentRunContext)
  if (!ctx) throw new Error("useAgentRun must be used inside AgentRunProvider")
  return ctx
}

/** Re-run `fn` whenever an agent run (or a tool inside it) finishes. */
export function useRefreshOnAgent(fn: () => void) {
  const { onFinished } = useAgentRun()
  const ref = React.useRef(fn)
  React.useEffect(() => { ref.current = fn })
  React.useEffect(() => onFinished(() => ref.current()), [onFinished])
}
