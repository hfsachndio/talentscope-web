"use client"

import { CheckIcon, HandIcon, PencilIcon, XIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAgentRun } from "@/hooks/use-agent-run"
import type { Decision } from "@/lib/types"

/** Human-in-the-loop: the agent is paused on draft_email until the recruiter decides. */
export function ApprovalCard() {
  const { view, decide } = useAgentRun()
  const requests = view.interrupt?.requests ?? []
  const [drafts, setDrafts] = React.useState(() => requests.map((r) => ({
    subject: String(r.args.subject ?? ""), body: String(r.args.body ?? ""), editing: false,
  })))
  const [busy, setBusy] = React.useState(false)

  async function submit(kind: "approve" | "reject") {
    setBusy(true)
    const decisions: Decision[] = requests.map((r, i) => {
      if (kind === "reject") return { type: "reject", message: "The recruiter declined this draft." }
      const d = drafts[i]
      const changed = d.subject !== String(r.args.subject ?? "") || d.body !== String(r.args.body ?? "")
      return changed ? { type: "edit", edited_action: { name: r.name, args: { ...r.args, subject: d.subject, body: d.body } } } : { type: "approve" }
    })
    await decide(decisions)
    setBusy(false)
  }

  return (
    <div className="rounded-lg border border-amber-300/40 bg-amber-300/[0.06] p-3 font-sans">
      <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-amber-200">
        <HandIcon className="size-4" /> Waiting for your approval
      </div>
      <p className="mb-3 text-[12px] text-console-muted">The outreach-writer drafted {requests.length === 1 ? "this email" : `${requests.length} emails`}. Nothing is saved until you approve; edits are applied before the tool runs.</p>
      <div className="space-y-3">
        {requests.map((r, i) => (
          <div key={i} className="rounded-md border border-console-border bg-black/20 p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-console-muted">
              <span className="font-mono uppercase">{String(r.args.kind ?? "email")}</span>
              <button className="flex items-center gap-1 hover:text-console-foreground" onClick={() => setDrafts((d) => d.map((x, j) => j === i ? { ...x, editing: !x.editing } : x))}>
                <PencilIcon className="size-3" />{drafts[i]?.editing ? "Preview" : "Edit"}
              </button>
            </div>
            {drafts[i]?.editing ? (
              <div className="space-y-2">
                <Input value={drafts[i].subject} onChange={(e) => setDrafts((d) => d.map((x, j) => j === i ? { ...x, subject: e.target.value } : x))}
                       className="h-8 border-console-border bg-black/30 text-[13px] text-console-foreground" />
                <Textarea value={drafts[i].body} rows={9} onChange={(e) => setDrafts((d) => d.map((x, j) => j === i ? { ...x, body: e.target.value } : x))}
                          className="border-console-border bg-black/30 text-[13px] text-console-foreground" />
              </div>
            ) : (
              <>
                <div className="text-[13px] font-medium text-console-foreground">{drafts[i]?.subject}</div>
                <div className="mt-1.5 max-h-56 overflow-y-auto text-[12.5px] leading-relaxed whitespace-pre-wrap text-console-muted">{drafts[i]?.body}</div>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" disabled={busy} onClick={() => submit("approve")} className="gap-1.5 bg-teal-400 text-teal-950 hover:bg-teal-300">
          <CheckIcon className="size-3.5" />Approve{drafts.some((d, i) => d.body !== String(requests[i]?.args.body ?? "") || d.subject !== String(requests[i]?.args.subject ?? "")) ? " with edits" : ""}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => submit("reject")} className="gap-1.5 text-console-muted hover:bg-white/5 hover:text-console-foreground">
          <XIcon className="size-3.5" />Reject
        </Button>
      </div>
    </div>
  )
}
