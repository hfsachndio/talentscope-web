import type { Recommendation, Stage } from "@/lib/types"

export const REC: Record<Recommendation, { label: string; tone: string }> = {
  strong_yes: { label: "Strong yes", tone: "bg-success/15 text-success border-success/30" },
  yes: { label: "Yes", tone: "bg-brand/12 text-brand border-brand/30" },
  maybe: { label: "Maybe", tone: "bg-warning/15 text-[color-mix(in_oklch,var(--warning)_75%,var(--foreground))] border-warning/35" },
  no: { label: "No", tone: "bg-danger/12 text-danger border-danger/30" },
}

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "new", label: "New", hint: "Uploaded, not yet decided" },
  { id: "shortlisted", label: "Shortlisted", hint: "Worth a conversation" },
  { id: "interview", label: "Interview", hint: "Invited / scheduled" },
  { id: "rejected", label: "Rejected", hint: "Not moving forward" },
]

export function scoreTone(score: number | null | undefined) {
  if (score == null) return "text-muted-foreground"
  if (score >= 80) return "text-success"
  if (score >= 65) return "text-brand"
  if (score >= 45) return "text-[color-mix(in_oklch,var(--warning)_80%,var(--foreground))]"
  return "text-danger"
}

export function scoreStroke(score: number | null | undefined) {
  if (score == null) return "var(--muted-foreground)"
  if (score >= 80) return "var(--success)"
  if (score >= 65) return "var(--brand)"
  if (score >= 45) return "var(--warning)"
  return "var(--danger)"
}

export function ms(n: number | null | undefined) {
  if (n == null) return "—"
  return n < 1000 ? `${n} ms` : `${(n / 1000).toFixed(n < 10000 ? 1 : 0)} s`
}

export function compact(n: number | null | undefined) {
  if (n == null) return "—"
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n)
}

export function usd(n: number | null | undefined) {
  if (n == null) return "—"
  return n === 0 ? "$0" : n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`
}

export function ago(iso: string | null | undefined) {
  if (!iso) return "—"
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return "just now"
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("")
}

export const KIND_LABEL: Record<string, string> = {
  must: "Must-have", nice: "Nice-to-have", red_flag: "Red flag",
}

const RULES: Record<string, string> = {
  min_years: "Experience", required_skills: "Skills", max_notice_weeks: "Notice period",
  work_authorization: "Work authorisation", languages: "Languages",
}

/** "max_notice_weeks: notice 12 wks vs max 6" → "Notice period: 12 wks vs max 6" */
export function knockoutReason(reason: string): string {
  const [rule, ...rest] = reason.split(":")
  const detail = rest.join(":").trim().replace(/^notice /, "")
  return RULES[rule.trim()] ? `${RULES[rule.trim()]}: ${detail}` : reason
}
