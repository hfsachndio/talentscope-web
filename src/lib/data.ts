"use client"
/** Data hooks: the browser reads/writes Supabase directly under row-level security. */
import useSWR, { mutate as globalMutate } from "swr"

import { supabaseBrowser } from "@/lib/supabase/client"
import type { Candidate, Email, Job, Memory, RedFlag, Rubric, Scorecard } from "@/lib/types"

const sb = () => supabaseBrowser()
// SWR's default deep-compare treats every Map as equal (no enumerable keys), which would swallow
// updates — compare Maps by reference instead.
const MAP_SAFE = { compare: (a: unknown, b: unknown) => a === b }

async function unwrap<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p
  if (error) throw new Error(error.message)
  return data as T
}

export function useUser() {
  return useSWR("auth:user", async () => {
    const { data } = await sb().auth.getUser()
    return data.user
  }, { revalidateOnFocus: false })
}

export type JobSummary = Job & { candidates: Pick<Candidate, "stage" | "score" | "knockout_passed">[] }

export function useJobs() {
  return useSWR("jobs", () => unwrap<JobSummary[]>(
    sb().from("jobs").select("*, candidates(stage, score, knockout_passed)").order("created_at", { ascending: false })))
}

export function useJob(id: string) {
  return useSWR(id ? ["job", id] : null, () => unwrap<Job>(sb().from("jobs").select("*").eq("id", id).single()))
}

export function useRubric(jobId: string) {
  return useSWR(jobId ? ["rubric", jobId] : null, () => unwrap<Rubric | null>(
    sb().from("rubrics").select("*").eq("job_id", jobId).order("version", { ascending: false }).limit(1).maybeSingle()))
}

const CANDIDATE_COLS = "id, job_id, display_name, email, file_name, file_path, stage, score, recommendation, knockout_passed, knockout_reasons, summary, facts, screened_at, created_at"

export function useCandidates(jobId: string) {
  return useSWR(jobId ? ["candidates", jobId] : null, () => unwrap<Candidate[]>(
    sb().from("candidates").select(CANDIDATE_COLS).eq("job_id", jobId)
      .order("score", { ascending: false, nullsFirst: false }).order("created_at")))
}

export function useCandidate(id: string | null) {
  return useSWR(id ? ["candidate", id] : null, () => unwrap<Candidate>(
    sb().from("candidates").select(`${CANDIDATE_COLS}, redacted_text, raw_text`).eq("id", id!).single()))
}

export function useScorecards(jobId: string) {
  return useSWR(jobId ? ["scorecards", jobId] : null, async () => {
    const rows = await unwrap<Scorecard[]>(sb().from("scorecards").select("*").eq("job_id", jobId).order("created_at", { ascending: false }))
    const latest = new Map<string, Scorecard>()
    for (const r of rows) if (!latest.has(r.candidate_id)) latest.set(r.candidate_id, r)
    return latest
  }, MAP_SAFE)
}

export function useCandidateDetail(id: string | null) {
  return useSWR(id ? ["candidate-detail", id] : null, async () => {
    const [flags, emails] = await Promise.all([
      unwrap<RedFlag[]>(sb().from("red_flags").select("*").eq("candidate_id", id!).order("severity")),
      unwrap<Email[]>(sb().from("emails").select("*").eq("candidate_id", id!).order("created_at", { ascending: false })),
    ])
    return { flags, emails }
  })
}

export function useJobFlags(jobId: string) {
  return useSWR(jobId ? ["job-flags", jobId] : null, async () => {
    const rows = await unwrap<(RedFlag & { candidate_id: string })[]>(
      sb().from("red_flags").select("id, candidate_id, kind, severity, detail, evidence, candidates!inner(job_id)").eq("candidates.job_id", jobId))
    const by = new Map<string, RedFlag[]>()
    for (const r of rows) by.set(r.candidate_id, [...(by.get(r.candidate_id) ?? []), r])
    return by
  }, MAP_SAFE)
}

export function useMemories() {
  return useSWR("memories", () => unwrap<Memory[]>(sb().from("memories").select("*").order("created_at")))
}

export function useProfile() {
  return useSWR("profile", async () => {
    const { data: u } = await sb().auth.getUser()
    if (!u.user) return null
    return unwrap<{ id: string; display_name: string | null; role: string; is_guest: boolean }>(
      sb().from("profiles").select("*").eq("id", u.user.id).single())
  })
}

// ── mutations ────────────────────────────────────────────────────────────────
export const db = {
  async createJob(input: Pick<Job, "title" | "department" | "location" | "description" | "knockouts">) {
    const { data: u } = await sb().auth.getUser()
    const job = await unwrap<Job>(sb().from("jobs").insert({ ...input, owner_id: u.user!.id }).select().single())
    globalMutate("jobs")
    return job
  },
  async updateJob(id: string, patch: Partial<Job>) {
    await unwrap(sb().from("jobs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id).select())
    globalMutate(["job", id])
    globalMutate("jobs")
  },
  async moveCandidate(id: string, jobId: string, stage: Candidate["stage"]) {
    const key = ["candidates", jobId]
    // optimistic: the table, deck and tallies update before the round trip
    await globalMutate(key, (cur?: Candidate[]) => cur?.map((c) => (c.id === id ? { ...c, stage } : c)), { revalidate: false })
    try {
      await unwrap(sb().from("candidates").update({ stage, updated_at: new Date().toISOString() }).eq("id", id).select("id"))
    } finally {
      await globalMutate(key)
      void globalMutate("jobs")
    }
  },
  async saveRubric(jobId: string, criteria: Rubric["criteria"], currentVersion: number) {
    const { data: u } = await sb().auth.getUser()
    await unwrap(sb().from("rubrics").insert({ job_id: jobId, owner_id: u.user!.id, version: currentVersion + 1,
                                                criteria, created_by: "user" }).select("id"))
    globalMutate(["rubric", jobId])
  },
  async addMemory(content: string) {
    const { data: u } = await sb().auth.getUser()
    await unwrap(sb().from("memories").insert({ owner_id: u.user!.id, content, source: "user" }).select("id"))
    globalMutate("memories")
  },
  async deleteMemory(id: string) {
    await unwrap(sb().from("memories").delete().eq("id", id).select("id"))
    globalMutate("memories")
  },
  async discardEmail(id: string, candidateId: string) {
    await unwrap(sb().from("emails").update({ status: "discarded" }).eq("id", id).select("id"))
    globalMutate(["candidate-detail", candidateId])
  },
  async cvUrl(path: string) {
    const { data, error } = await sb().storage.from("cvs").createSignedUrl(path, 120)
    if (error) throw new Error(error.message)
    return data.signedUrl
  },
}

export function refreshJob(jobId: string) {
  for (const k of [["candidates", jobId], ["rubric", jobId], ["scorecards", jobId], ["job", jobId], ["job-flags", jobId]]) globalMutate(k)
  globalMutate((key) => Array.isArray(key) && (key[0] === "candidate-detail" || key[0] === "candidate"))
  globalMutate("jobs")
  globalMutate("memories")
}
