"use client"

import {
  AlertTriangleIcon, CheckIcon, ClipboardListIcon, CopyIcon, EyeIcon, EyeOffIcon, FileDownIcon, MailIcon, MailXIcon,
  MessageSquareQuoteIcon, ShieldCheckIcon, Trash2Icon, XIcon,
} from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { RecBadge, ScoreRing } from "@/components/app/score"
import { KnockoutBadge } from "@/components/role/candidate-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useAgentRun, useRefreshOnAgent } from "@/hooks/use-agent-run"
import { db, useCandidate, useCandidateDetail } from "@/lib/data"
import { KIND_LABEL, STAGES, ago } from "@/lib/format"
import type { Rubric, Scorecard, Stage } from "@/lib/types"
import { cn } from "@/lib/utils"

const SEVERITY = { high: "border-danger/30 bg-danger/8 text-danger", medium: "border-warning/40 bg-warning/10", low: "border-border bg-muted/40" }

export function CandidateSheet({ id, onClose, rubric, scorecard }:
  { id: string | null; onClose: () => void; rubric: Rubric | null | undefined; scorecard?: Scorecard }) {
  const { data: c, mutate } = useCandidate(id)
  const { data: detail, mutate: mutateDetail } = useCandidateDetail(id)
  const { start, busy } = useAgentRun()
  const [blind, setBlind] = React.useState(false)
  useRefreshOnAgent(() => { mutate(); mutateDetail() })

  const criteria = rubric?.criteria ?? []
  const ask = (kind: "invite" | "rejection" | "kit") => {
    if (!c) return
    const msg = kind === "kit"
      ? `Create an interview kit for candidate ${c.id} (${c.display_name}) using the interview-kit-writer.`
      : `Draft ${kind === "invite" ? "an interview invitation" : "a rejection"} email for candidate ${c.id} (${c.display_name}) using the outreach-writer.`
    const label = kind === "kit" ? "Interview kit" : kind === "invite" ? "Draft invitation" : "Draft rejection"
    start("chat", msg, { label, display: `${label} for ${c.display_name}` })
    toast.message("Agent started", { description: "Follow it in the console →" })
  }

  return (
    <Sheet open={Boolean(id)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {!c ? (
          <div className="space-y-3 p-6"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-24" /><Skeleton className="h-64" /></div>
        ) : (
          <>
            <SheetHeader className="border-b p-6 pb-5">
              <div className="flex items-start gap-4 pr-6">
                <ScoreRing score={c.score} size={64} />
                <div className="min-w-0 flex-1">
                  <SheetTitle className="text-xl">{c.display_name}</SheetTitle>
                  <SheetDescription className="mt-0.5">
                    {[c.facts?.current_title, c.facts?.years_experience != null ? `${c.facts.years_experience} yrs` : null, c.facts?.location].filter(Boolean).join(" · ")}
                  </SheetDescription>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <RecBadge rec={c.recommendation} /><KnockoutBadge c={c} />
                    {scorecard && <Badge variant="outline" className="text-muted-foreground">rubric v{scorecard.rubric_version}</Badge>}
                  </div>
                </div>
                <Select value={c.stage} onValueChange={async (v) => { await db.moveCandidate(c.id, c.job_id, v as Stage); mutate() }}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>{STAGES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" disabled={busy} onClick={() => ask("invite")}><MailIcon className="size-4" />Draft invite</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => ask("rejection")}><MailXIcon className="size-4" />Draft rejection</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => ask("kit")}><ClipboardListIcon className="size-4" />Interview kit</Button>
                {c.file_path && (
                  <Button size="sm" variant="ghost" onClick={async () => window.open(await db.cvUrl(c.file_path!), "_blank")}><FileDownIcon className="size-4" />Original CV</Button>
                )}
              </div>
            </SheetHeader>

            <div className="space-y-7 p-6">
              {c.summary && <p className="text-[15px] leading-relaxed">{c.summary}</p>}

              {c.knockout_passed === false && (
                <Block title="Knockout result">
                  <div className="rounded-lg border border-danger/30 bg-danger/8 p-3 text-sm">
                    <div className="mb-1 font-medium text-danger">Failed hard requirements — not scored</div>
                    <ul className="list-inside list-disc text-muted-foreground">{c.knockout_reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                  </div>
                </Block>
              )}

              {scorecard ? (
                <Block title="Scorecard" hint="Every score cites the CV. Quotes the model invented are detected and removed automatically.">
                  <div className="space-y-2.5">
                    {criteria.map((cr) => {
                      const s = scorecard.criteria.find((x) => x.criterion_id === cr.id)
                      return (
                        <div key={cr.id} className={cn("rounded-lg border p-3", cr.kind === "red_flag" && "border-dashed")}>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{cr.name}</span>
                            <Badge variant="outline" className="text-[10px]">{KIND_LABEL[cr.kind]} · w{cr.weight}</Badge>
                            <span className="ml-auto flex items-center gap-2">
                              <ScoreBar value={s?.score ?? 0} red={cr.kind === "red_flag"} />
                              <span className="w-6 text-right font-mono text-sm tabular-nums">{s?.score ?? 0}/5</span>
                            </span>
                          </div>
                          {s?.rationale && <p className="mt-1.5 text-sm text-muted-foreground">{s.rationale}</p>}
                          {s?.evidence?.map((q, i) => (
                            <blockquote key={i} className="mt-2 flex gap-2 rounded-md border-l-2 border-brand bg-brand-soft/40 px-3 py-1.5 text-sm">
                              <MessageSquareQuoteIcon className="mt-0.5 size-3.5 shrink-0 text-brand" /><span>{q}</span>
                            </blockquote>
                          ))}
                        </div>
                      )
                    })}
                  </div>
                  {(scorecard.strengths.length > 0 || scorecard.gaps.length > 0) && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <ListCard title="Strengths" icon={<CheckIcon className="size-3.5 text-success" />} items={scorecard.strengths} />
                      <ListCard title="Gaps to probe" icon={<XIcon className="size-3.5 text-danger" />} items={scorecard.gaps} />
                    </div>
                  )}
                </Block>
              ) : c.knockout_passed !== false && (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Not screened yet — run <b>Screen candidates</b> to score against the rubric.</div>
              )}

              {detail && detail.flags.length > 0 && (
                <Block title={`Red flags (${detail.flags.length})`} hint="Signals to verify in interview — not automatic rejections.">
                  <div className="space-y-2">
                    {detail.flags.map((f) => (
                      <div key={f.id} className={cn("rounded-lg border p-3 text-sm", SEVERITY[f.severity])}>
                        <div className="flex items-center gap-2 font-medium"><AlertTriangleIcon className="size-3.5" />{f.kind.replaceAll("_", " ")}
                          <Badge variant="outline" className="ml-auto text-[10px]">{f.severity}</Badge></div>
                        <p className="mt-1 text-foreground/85">{f.detail}</p>
                        {f.evidence && <p className="mt-1 font-mono text-xs text-muted-foreground">{f.evidence}</p>}
                      </div>
                    ))}
                  </div>
                </Block>
              )}

              {detail?.kit && (
                <Block title="Interview kit" hint={`Generated ${ago(detail.kit.created_at)}`}>
                  <ol className="space-y-3">
                    {detail.kit.questions.map((q, i) => (
                      <li key={i} className="rounded-lg border p-3 text-sm">
                        <div className="font-medium">{i + 1}. {q.question}</div>
                        <div className="mt-1 text-xs text-brand">Probes: {q.targets}</div>
                        <div className="mt-1.5 text-muted-foreground"><b className="text-foreground">Strong answer:</b> {q.good_answer}</div>
                        {q.follow_up && <div className="mt-1 text-muted-foreground"><b className="text-foreground">Follow-up:</b> {q.follow_up}</div>}
                      </li>
                    ))}
                  </ol>
                </Block>
              )}

              {detail && detail.emails.filter((e) => e.status !== "discarded").length > 0 && (
                <Block title="Approved emails" hint="Saved only after you approved them in the console.">
                  <div className="space-y-2">
                    {detail.emails.filter((e) => e.status !== "discarded").map((e) => (
                      <div key={e.id} className="rounded-lg border p-3 text-sm">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize">{e.kind.replace("_", "-")}</Badge>
                          <span className="truncate font-medium">{e.subject}</span>
                          <span className="ml-auto flex gap-1">
                            <Button size="icon" variant="ghost" className="size-7" aria-label="Copy" onClick={() => { navigator.clipboard.writeText(`Subject: ${e.subject}\n\n${e.body}`); toast.success("Copied") }}><CopyIcon className="size-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="size-7" aria-label="Discard" onClick={() => db.discardEmail(e.id, c.id)}><Trash2Icon className="size-3.5" /></Button>
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{e.body}</p>
                      </div>
                    ))}
                  </div>
                </Block>
              )}

              <Block title="Fairness receipt" hint="What the scorer was not allowed to see.">
                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <div className="flex items-center gap-2 font-medium"><ShieldCheckIcon className="size-4 text-success" />Blind scoring</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(c.facts?.redaction ?? {}).map(([k, v]) => <Badge key={k} variant="secondary">{k.replaceAll("_", " ")} ×{v}</Badge>)}
                    {Object.keys(c.facts?.redaction ?? {}).length === 0 && <span className="text-muted-foreground">No identity fields detected.</span>}
                  </div>
                  <Button size="sm" variant="ghost" className="mt-2 -ml-2" onClick={() => setBlind((b) => !b)}>
                    {blind ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}{blind ? "Hide" : "Show"} the blind CV the AI scored
                  </Button>
                  {blind && <pre className="mt-2 max-h-80 overflow-auto rounded-md border bg-background p-3 font-mono text-xs whitespace-pre-wrap">{c.redacted_text}</pre>}
                </div>
              </Block>

              {c.facts?.timeline && c.facts.timeline.length > 0 && (
                <Block title="Experience timeline">
                  <ol className="relative space-y-3 border-l pl-4">
                    {c.facts.timeline.map((r, i) => (
                      <li key={i} className="text-sm">
                        <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-background bg-brand" />
                        <div className="font-medium">{r.title}{r.company ? ` · ${r.company}` : ""}</div>
                        <div className="text-xs text-muted-foreground">{r.start || "?"} – {r.end || "?"}{r.employment_type && r.employment_type !== "unknown" ? ` · ${r.employment_type.replace("_", " ")}` : ""}</div>
                      </li>
                    ))}
                  </ol>
                </Block>
              )}
              <Separator />
              <p className="text-xs text-muted-foreground">Added {ago(c.created_at)}{c.file_name ? ` from ${c.file_name}` : ""}{c.screened_at ? ` · screened ${ago(c.screened_at)}` : ""}</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <span className="text-right text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function ScoreBar({ value, red }: { value: number; red?: boolean }) {
  return (
    <span className="flex h-1.5 w-20 overflow-hidden rounded-full bg-muted">
      <span className={cn("h-full rounded-full transition-all", red ? (value >= 3 ? "bg-danger" : "bg-muted-foreground/40") : "bg-brand")} style={{ width: `${(value / 5) * 100}%` }} />
    </span>
  )
}

function ListCard({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-1.5 text-xs font-semibold text-muted-foreground uppercase">{title}</div>
      <ul className="space-y-1 text-sm">{items.map((s) => <li key={s} className="flex gap-2">{icon}<span>{s}</span></li>)}</ul>
    </div>
  )
}
