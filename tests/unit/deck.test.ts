import { describe, expect, it } from "vitest"

import { buildDeck, knockoutRequirements, mustHaves, swipeDecision, years } from "@/lib/deck"
import type { Candidate, Criterion, Scorecard } from "@/lib/types"

const cand = (p: Partial<Candidate>): Candidate => ({
  id: "x", job_id: "j", display_name: "X", email: null, file_name: null, file_path: null, stage: "new",
  score: null, recommendation: null, knockout_passed: true, knockout_reasons: [], summary: null, facts: {},
  screened_at: null, created_at: "2026-01-01", ...p,
})

describe("swipe deck", () => {
  it("queues only screened, undecided candidates who passed knockouts, best first", () => {
    const deck = buildDeck([
      cand({ id: "a", score: 52 }),
      cand({ id: "b", score: 91 }),
      cand({ id: "c", score: null }),                    // not screened
      cand({ id: "d", score: 80, stage: "shortlisted" }), // already decided
      cand({ id: "e", score: 70, knockout_passed: false }),
    ])
    expect(deck.map((c) => c.id)).toEqual(["b", "a"])
  })

  it("turns server knockout checks into pass / fail / unverified", () => {
    const c = cand({ facts: { knockout_checks: [
      { rule: "min_years", ok: true, detail: "6 yrs vs required 2" },
      { rule: "max_notice_weeks", ok: null, detail: "notice not stated" },
      { rule: "languages", ok: false, detail: "missing: german" },
    ] } })
    expect(knockoutRequirements(c, {}).map((r) => r.status)).toEqual(["pass", "unknown", "fail"])
  })

  it("falls back to stored failure reasons for older rows", () => {
    const c = cand({ knockout_passed: false, knockout_reasons: ["max_notice_weeks: notice 12 wks vs max 8"] })
    const reqs = knockoutRequirements(c, { min_years: 3, max_notice_weeks: 8, required_skills: [] })
    expect(reqs).toEqual([
      { label: "Minimum experience", status: "unknown" },
      { label: "Notice period", status: "fail" },
    ])
  })

  it("scores must-have criteria from the scorecard", () => {
    const rubric: Criterion[] = [
      { id: "m1", name: "ICU", description: "", weight: 5, kind: "must" },
      { id: "m2", name: "ALS", description: "", weight: 4, kind: "must" },
      { id: "n1", name: "Bonus", description: "", weight: 2, kind: "nice" },
    ]
    const sc = { criteria: [{ criterion_id: "m1", score: 4, evidence: [], rationale: "" }] } as unknown as Scorecard
    expect(mustHaves(rubric, sc)).toEqual([
      { label: "ICU", score: 4, status: "pass" },
      { label: "ALS", score: 0, status: "fail" },
    ])
  })

  it("decides a swipe only past the threshold", () => {
    expect(swipeDecision(150)).toBe("shortlisted")
    expect(swipeDecision(-150)).toBe("rejected")
    expect(swipeDecision(40)).toBeNull()
    expect(years(6)).toBe("6 yrs")
    expect(years(1)).toBe("1 yr")
    expect(years(2.5)).toBe("2.5 yrs")
    expect(years(null)).toBe("—")
  })
})
