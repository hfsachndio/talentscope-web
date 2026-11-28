import { describe, expect, it } from "vitest"

import { EMPTY, reduce, type RunView } from "@/hooks/use-agent-run"
import type { AgentEvent } from "@/lib/types"

let seq = 0
const ev = (e: Record<string, unknown>) => ({ seq: ++seq, t: 1000 + seq, ...e }) as AgentEvent
const run = (events: Record<string, unknown>[]) =>
  events.map(ev).reduce<RunView>(reduce, { ...EMPTY, status: "running" })

describe("agent run reducer", () => {
  it("nests sub-agent tool calls under the delegating task", () => {
    const v = run([
      { type: "run", run_id: "r1", thread_id: "t", kind: "rubric", model: "m", prompt_version: "v2" },
      { type: "agent_start", name: "rubric-builder", task: "Create rubric", tool_call_id: "a1" },
      { type: "tool_start", name: "save_rubric", agent: "rubric-builder", tool_call_id: "t1", args: "{}" },
      { type: "tool_end", name: "save_rubric", agent: "rubric-builder", tool_call_id: "t1", ok: true, result: "Saved v1" },
      { type: "agent_end", tool_call_id: "a1", ok: true, result: "done" },
    ])
    expect(v.runId).toBe("r1")
    expect(v.trace).toHaveLength(1)
    expect(v.trace[0]).toMatchObject({ kind: "agent", name: "rubric-builder", status: "ok" })
    expect(v.trace[0].children[0]).toMatchObject({ name: "save_rubric", status: "ok", result: "Saved v1" })
  })

  it("attaches progress notes to the running tool and streams tokens", () => {
    const v = run([
      { type: "tool_start", name: "score_candidates", agent: "talentscope", tool_call_id: "s", args: "{}" },
      { type: "progress", agent: "talentscope", event: "scoring", candidate: "C-1A2B", status: "done", score: 91, recommendation: "strong_yes", quotes_dropped: 2 },
      { type: "token", text: "Shortlisted " }, { type: "token", text: "Ayesha." },
    ])
    expect(v.trace[0].notes[0]).toContain("C-1A2B scored 91")
    expect(v.trace[0].notes[0]).toContain("2 unverifiable quote(s) rejected")
    expect(v.answer).toBe("Shortlisted Ayesha.")
  })

  it("surfaces interrupts and seals running nodes when done", () => {
    const v = run([
      { type: "run", run_id: "r2", thread_id: "t", kind: "chat", model: "m", prompt_version: "v2" },
      { type: "tool_start", name: "draft_email", agent: "outreach-writer", tool_call_id: "d", args: "{}" },
      { type: "interrupt", run_id: "r2", action_requests: [{ name: "draft_email", args: { subject: "Hi" } }], review_configs: [] },
      { type: "done", final: "", status: "interrupted", latency_ms: 1200, llm_calls: 3, tokens_in: 10, tokens_out: 5, cost_usd: 0, models: [], fallback_used: false },
    ])
    expect(v.status).toBe("interrupted")
    expect(v.interrupt?.requests[0].name).toBe("draft_email")
    expect(v.trace[0].status).toBe("ok")
    expect(v.usage?.llm_calls).toBe(3)
  })

  it("records errors and failed status", () => {
    const v = run([{ type: "error", message: "boom" },
                   { type: "done", final: "", status: "failed", latency_ms: 1, llm_calls: 0, tokens_in: 0, tokens_out: 0, cost_usd: 0, models: [], fallback_used: false }])
    expect(v.status).toBe("failed")
    expect(v.error).toBe("boom")
  })
})
