"use client"
import useSWR from "swr"

import { api } from "@/lib/agent"
import type { AgentEvent } from "@/lib/types"

export interface Overview {
  daily: { day: string; runs: number; failed: number; fallbacks: number; tokens: number; cost: number; p50: number; p95: number }[]
  totals: { runs: number; failed: number; awaiting_approval: number; fallbacks: number; tokens: number; cost: number; p50: number; p95: number; avg_llm_calls: number }
  by_kind: { kind: string; runs: number; avg_latency: number; failed: number }[]
  tools: { name: string; calls: number; errors: number }[]
  people: { users: number; guests: number; new_24h: number }
  migrations: { applied: string[]; pending: string[]; latest: string | null }
  last_eval: { metrics: EvalMetrics; finished_at: string } | null
  read_only: boolean
}

export interface AdminRun {
  id: string; kind: string; status: string; model: string; prompt_version: string; llm_calls: number; tokens_in: number; tokens_out: number
  cost_usd: number; latency_ms: number | null; fallback_used: boolean; error: string | null; started_at: string; job_title: string | null
  owner: string; mine: boolean
}

export interface EvalMetrics {
  cases: number; errors: number; band_accuracy: number; range_accuracy: number; knockout_accuracy: number; ranking_ok: boolean
  roles?: number; ranking_accuracy?: number; ranking_by_role?: Record<string, boolean>
  evidence_precision: number | null; p50_latency_ms: number; p95_latency_ms: number; llm_calls?: number; tokens_in?: number; tokens_out?: number; cost_usd?: number
  error?: string
}
export interface EvalCase {
  role?: string; role_title?: string; strongest?: boolean
  case: string; name?: string; score?: number; recommendation?: string; expected: { min: number; max: number; bands: string[]; knockout: boolean }
  band_ok?: boolean; range_ok?: boolean; knockout_ok: boolean; knockout_passed?: boolean; quotes_total?: number; quotes_dropped?: number; latency_ms?: number; error?: string
}
export interface EvalRun { id: string; status: string; model: string; prompt_version: string; metrics: EvalMetrics; results: EvalCase[]; started_at: string; finished_at: string | null }

export interface Settings {
  chat_model: string; fast_model: string; temperature: number; prompt_version: "v1" | "v2"; guest_daily_runs: number; user_daily_runs: number
  models: string[]; prompt_versions: Record<string, string>; read_only: boolean
}

export const useOverview = (days: number) => useSWR(["admin-overview", days], () => api<Overview>(`/v1/admin/overview?days=${days}`), { refreshInterval: 30_000 })
export const useAdminRuns = (status?: string, kind?: string) =>
  useSWR(["admin-runs", status, kind], () => api<{ runs: AdminRun[]; read_only: boolean }>(`/v1/admin/runs?limit=100${status ? `&status=${status}` : ""}${kind ? `&kind=${kind}` : ""}`), { refreshInterval: 15_000 })
export const useAdminRun = (id: string) => useSWR(["admin-run", id], () => api<{ run: AdminRun & Record<string, unknown>; events: AgentEvent[] }>(`/v1/admin/runs/${id}`))
export const useEvals = () => useSWR("admin-evals", () => api<{ evals: EvalRun[]; read_only: boolean }>("/v1/admin/evals"))
export const useSettings = () => useSWR("admin-settings", () => api<Settings>("/v1/admin/settings"))
export const useAdminUsers = () => useSWR("admin-users", () => api<{ users: { owner: string; role: string; is_guest: boolean; created_at: string; last_sign_in_at: string | null; jobs: number; candidates: number; runs: number; runs_24h: number; mine: boolean; owner_id: string | null }[]; read_only: boolean }>("/v1/admin/users"))
export const useAudit = () => useSWR("admin-audit", () => api<{ entries: { id: number; action: string; target_type: string | null; target_id: string | null; details: Record<string, unknown>; created_at: string; owner: string; mine: boolean }[]; read_only: boolean }>("/v1/admin/audit?limit=200"))
