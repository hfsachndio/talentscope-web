import type { Candidate, Criterion, Knockouts, Scorecard } from "@/lib/types"

/** Screened candidates still waiting for a decision, best match first. */
export function buildDeck(candidates: Candidate[]): Candidate[] {
  return candidates
    .filter((c) => c.stage === "new" && c.score != null && c.knockout_passed !== false)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.created_at.localeCompare(b.created_at))
}

export type CheckStatus = "pass" | "fail" | "unknown"
export interface Requirement { label: string; status: CheckStatus; detail?: string }

const RULE_LABEL: Record<string, string> = {
  min_years: "Minimum experience",
  required_skills: "Required skills",
  max_notice_weeks: "Notice period",
  work_authorization: "Work authorisation",
  languages: "Languages",
}

/** The job's hard requirements (knockouts) as checked by the server for this candidate. */
export function knockoutRequirements(c: Candidate, rules: Knockouts | undefined): Requirement[] {
  const checks = c.facts?.knockout_checks
  if (checks?.length) {
    return checks.map((k) => ({
      label: RULE_LABEL[k.rule] ?? k.rule,
      status: k.ok === true ? "pass" : k.ok === false ? "fail" : "unknown",
      detail: k.detail,
    }))
  }
  // older rows: only failures were stored
  const failed = new Set((c.knockout_reasons ?? []).map((r) => r.split(":")[0]))
  return Object.entries(rules ?? {})
    .filter(([, v]) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0))
    .map(([rule]) => ({ label: RULE_LABEL[rule] ?? rule, status: failed.has(rule) ? "fail" : c.knockout_passed ? "pass" : "unknown" }))
}

/** Must-have rubric criteria with the candidate's 0-5 evidence score. */
export function mustHaves(rubric: Criterion[] | undefined, sc: Scorecard | undefined): (Requirement & { score: number })[] {
  return (rubric ?? [])
    .filter((c) => c.kind === "must")
    .map((c) => {
      const score = sc?.criteria.find((x) => x.criterion_id === c.id)?.score ?? 0
      return { label: c.name, score, status: score >= 3 ? "pass" : score <= 1 ? "fail" : "unknown" }
    })
}

export function years(n: number | null | undefined): string {
  if (n == null) return "—"
  const r = Math.round(n * 10) / 10
  return `${r % 1 === 0 ? r.toFixed(0) : r} yr${r === 1 ? "" : "s"}`
}

/** Horizontal drag distance (px) past which a release counts as a decision. */
export const SWIPE_THRESHOLD = 110

export function swipeDecision(dx: number): "shortlisted" | "rejected" | null {
  if (dx >= SWIPE_THRESHOLD) return "shortlisted"
  if (dx <= -SWIPE_THRESHOLD) return "rejected"
  return null
}
