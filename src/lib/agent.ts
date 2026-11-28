"use client"
import { supabaseBrowser } from "@/lib/supabase/client"
import type { AgentEvent, Decision } from "@/lib/types"

export const AGENT_URL = (process.env.NEXT_PUBLIC_AGENT_URL ?? "https://talentscope-agent.vercel.app").replace(/\/$/, "")

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function token(): Promise<string> {
  const { data } = await supabaseBrowser().auth.getSession()
  const t = data.session?.access_token
  if (!t) throw new ApiError(401, "You are signed out. Refresh the page to start a new session.")
  return t
}

async function errorFrom(res: Response): Promise<ApiError> {
  let msg = `${res.status} ${res.statusText}`
  try {
    const body = await res.json()
    msg = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail ?? body)
  } catch {
    /* non-JSON error */
  }
  return new ApiError(res.status, msg)
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set("Authorization", `Bearer ${await token()}`)
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json")
  const res = await fetch(`${AGENT_URL}${path}`, { ...init, headers })
  if (!res.ok) throw await errorFrom(res)
  return res.json() as Promise<T>
}

/** POST that returns a Server-Sent Events stream of agent events. */
export async function streamEvents(path: string, body: unknown, onEvent: (e: AgentEvent) => void,
                                   signal?: AbortSignal): Promise<void> {
  const res = await fetch(`${AGENT_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok || !res.body) throw await errorFrom(res)
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ""
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    let idx: number
    while ((idx = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, idx)
      buf = buf.slice(idx + 2)
      for (const line of frame.split("\n")) {
        if (line.startsWith("data: ")) {
          try {
            onEvent(JSON.parse(line.slice(6)) as AgentEvent)
          } catch {
            /* ignore malformed frame */
          }
        }
      }
    }
  }
}

export const agent = {
  startRun: (jobId: string, body: { kind: "rubric" | "screen" | "chat"; message?: string; thread_id?: string },
             onEvent: (e: AgentEvent) => void, signal?: AbortSignal) =>
    streamEvents(`/v1/jobs/${jobId}/runs`, body, onEvent, signal),
  resume: (runId: string, decisions: Decision[], onEvent: (e: AgentEvent) => void, signal?: AbortSignal) =>
    streamEvents(`/v1/runs/${runId}/resume`, { decisions }, onEvent, signal),
  uploadCv: async (jobId: string, file: File) => {
    const fd = new FormData()
    fd.append("file", file)
    return api<{ candidate: { id: string; display_name: string; redactions: number } }>(
      `/v1/jobs/${jobId}/candidates`, { method: "POST", body: fd })
  },
  loadSample: (role: string) =>
    api<{ job_id: string; created: boolean }>("/v1/samples/load", { method: "POST", body: JSON.stringify({ role }) }),
  loadDemo: () =>
    api<{ jobs: Record<string, string>; open: string; created: number }>("/v1/samples/demo", { method: "POST" }),
  reapplyKnockouts: (jobId: string) => api(`/v1/jobs/${jobId}/knockouts/apply`, { method: "POST" }),
  deleteJob: (jobId: string) => api(`/v1/jobs/${jobId}`, { method: "DELETE" }),
  usage: () => api<Usage>("/v1/usage"),
  run: (runId: string) => api<{ run: Record<string, unknown>; events: AgentEvent[] }>(`/v1/runs/${runId}`),
  jobRuns: (jobId: string) => api<{ runs: RunSummary[] }>(`/v1/jobs/${jobId}/runs`),
}

export interface Usage {
  used: number
  limit: number | null
  tokens_24h: number
  avg_latency_ms: number
  is_admin: boolean
  is_guest: boolean
}

export interface RunSummary {
  id: string
  kind: string
  status: string
  latency_ms: number | null
  llm_calls: number
  tokens_in: number
  tokens_out: number
  fallback_used: boolean
  started_at: string
  final: string | null
  message: string | null
  thread_id: string
}
