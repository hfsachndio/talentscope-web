export type Stage = "new" | "shortlisted" | "interview" | "rejected"
export type Recommendation = "strong_yes" | "yes" | "maybe" | "no"

export interface Job {
  id: string
  title: string
  department: string | null
  location: string | null
  description: string
  status: "draft" | "active" | "closed"
  knockouts: Knockouts
  is_sample: boolean
  sample_key: string | null
  created_at: string
}

export interface Knockouts {
  min_years?: number | null
  required_skills?: string[]
  max_notice_weeks?: number | null
  work_authorization?: string[]
  languages?: string[]
}

export interface Criterion {
  id: string
  name: string
  description: string
  weight: number
  kind: "must" | "nice" | "red_flag"
  signals?: string[]
}

export interface Rubric {
  id: string
  job_id: string
  version: number
  criteria: Criterion[]
  created_by: "agent" | "user"
  created_at: string
}

export interface Role { title: string; company?: string; start?: string; end?: string; employment_type?: string }

export interface Facts {
  full_name?: string
  location?: string
  years_experience?: number
  current_title?: string
  work_authorization?: string[]
  notice_period_weeks?: number | null
  skills?: string[]
  education?: string[]
  languages?: string[]
  timeline?: Role[]
  redaction?: Record<string, number>
}

export interface Candidate {
  id: string
  job_id: string
  display_name: string
  email: string | null
  file_name: string | null
  file_path: string | null
  stage: Stage
  score: number | null
  recommendation: Recommendation | null
  knockout_passed: boolean | null
  knockout_reasons: string[]
  summary: string | null
  facts: Facts
  redacted_text?: string
  raw_text?: string
  screened_at: string | null
  created_at: string
}

export interface CriterionScore { criterion_id: string; score: number; evidence: string[]; rationale: string }

export interface Scorecard {
  id: string
  candidate_id: string
  rubric_version: number
  overall: number
  recommendation: Recommendation
  criteria: CriterionScore[]
  strengths: string[]
  gaps: string[]
  created_at: string
}

export interface RedFlag { id: string; kind: string; severity: "low" | "medium" | "high"; detail: string; evidence: string | null }

export interface Email {
  id: string
  candidate_id: string
  kind: "invite" | "rejection" | "follow_up"
  subject: string
  body: string
  status: "pending_approval" | "approved" | "discarded"
  created_at: string
}

export interface InterviewQuestion { question: string; targets: string; good_answer: string; follow_up?: string }
export interface InterviewKit { id: string; candidate_id: string; questions: InterviewQuestion[]; created_at: string }
export interface Memory { id: string; content: string; source: "user" | "agent"; created_at: string }

// ── agent stream events ──────────────────────────────────────────────────────
export interface Todo { content: string; status: "pending" | "in_progress" | "completed" }

export type AgentEvent = { seq: number; t: number } & (
  | { type: "run"; run_id: string; thread_id: string; kind: string; model: string; prompt_version: string }
  | { type: "todos"; agent: string; todos: Todo[] }
  | { type: "agent_start"; name: string; task: string; tool_call_id: string }
  | { type: "agent_end"; tool_call_id: string; ok: boolean; result: string }
  | { type: "tool_start"; name: string; agent: string; tool_call_id: string; args: string }
  | { type: "tool_end"; name: string; agent: string; tool_call_id: string; ok: boolean; result: string }
  | { type: "progress"; agent: string; event: string; [k: string]: unknown }
  | { type: "token"; text: string }
  | { type: "interrupt"; run_id: string; action_requests: ActionRequest[]; review_configs: { action_name: string; allowed_decisions: string[] }[] }
  | { type: "error"; message: string }
  | { type: "done"; final: string; status: "completed" | "interrupted" | "failed"; latency_ms: number; llm_calls: number; tokens_in: number; tokens_out: number; cost_usd: number; models: string[]; fallback_used: boolean }
)

export interface ActionRequest { name: string; args: Record<string, unknown>; description?: string }

export type Decision =
  | { type: "approve" }
  | { type: "reject"; message?: string }
  | { type: "edit"; edited_action: { name: string; args: Record<string, unknown> } }
