"use client"
import { ArrowLeftIcon, DownloadIcon, PrinterIcon } from "lucide-react"
import Link from "next/link"

import { RecBadge } from "@/components/app/score"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { useCandidates, useJob, useJobFlags, useRubric, useScorecards } from "@/lib/data"
import { KIND_LABEL, REC, STAGES, knockoutReason } from "@/lib/format"

export function ShortlistReport({ jobId }: { jobId: string }) {
  const { data: job } = useJob(jobId)
  const { data: rubric } = useRubric(jobId)
  const { data: candidates } = useCandidates(jobId)
  const { data: scorecards } = useScorecards(jobId)
  const { data: flags } = useJobFlags(jobId)
  if (!job || !candidates) return <div className="p-10 text-sm text-muted-foreground">Preparing report…</div>

  const ranked = [...candidates].sort((a, b) => (b.score ?? -1) - (a.score ?? -1))

  function csv() {
    const crit = rubric?.criteria ?? []
    const head = ["rank", "name", "email", "score", "recommendation", "stage", "knockout", ...crit.map((c) => c.name), "summary"]
    const rows = ranked.map((c, i) => {
      const sc = scorecards?.get(c.id)
      return [c.score != null ? i + 1 : "", c.display_name, c.email ?? "", c.score ?? "", c.recommendation ? REC[c.recommendation].label : "",
              c.stage, c.knockout_passed === false ? `failed: ${c.knockout_reasons.map(knockoutReason).join("; ")}` : c.knockout_passed ? "passed" : "",
              ...crit.map((cr) => sc?.criteria.find((x) => x.criterion_id === cr.id)?.score ?? ""), c.summary ?? ""]
    })
    const body = [head, ...rows].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }))
    a.download = `${job!.title.replace(/\W+/g, "-").toLowerCase()}-shortlist.csv`
    a.click()
  }

  return (
    <div className="h-full overflow-y-auto bg-muted/30 print:bg-white">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between border-b bg-background/90 px-6 py-3 backdrop-blur">
        <Button asChild variant="ghost" size="sm"><Link href={`/app/roles/${jobId}`}><ArrowLeftIcon className="size-4" />Back to role</Link></Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={csv}><DownloadIcon className="size-4" />CSV</Button>
          <Button size="sm" onClick={() => window.print()}><PrinterIcon className="size-4" />Save as PDF</Button>
        </div>
      </div>
      <article className="mx-auto my-8 max-w-4xl rounded-xl border bg-card p-10 shadow-sm print:my-0 print:border-0 print:p-0 print:shadow-none">
        <header className="flex items-start justify-between border-b pb-6">
          <div>
            <div className="text-xs font-semibold tracking-widest text-brand uppercase">Shortlist report</div>
            <h1 className="mt-1 text-2xl font-semibold">{job.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{[job.department, job.location].filter(Boolean).join(" · ")} · generated {new Date().toLocaleDateString()}</p>
          </div>
          <LogoMark className="size-9" />
        </header>
        <section className="grid grid-cols-4 gap-4 border-b py-6 text-center">
          {[["Candidates", candidates.length], ["Screened", candidates.filter((c) => c.screened_at).length],
            ["Knocked out", candidates.filter((c) => c.knockout_passed === false).length], ["Shortlisted+", candidates.filter((c) => c.stage === "shortlisted" || c.stage === "interview").length]].map(([l, v]) => (
            <div key={l as string}><div className="text-2xl font-semibold tabular-nums">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>
          ))}
        </section>
        <section className="py-6">
          <h2 className="mb-3 font-semibold">Ranking</h2>
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="w-8 py-2 pr-2">#</th><th className="w-36 pr-3">Candidate</th><th className="w-14 pr-3 text-center">Score</th><th className="w-28 pr-3">Verdict</th><th className="w-24 pr-3">Stage</th><th>Notes</th></tr></thead>
            <tbody>
              {ranked.map((c, i) => (
                <tr key={c.id} className="border-b align-top last:border-0">
                  <td className="py-2.5 pr-2 font-mono text-xs">{c.score != null ? i + 1 : "n/a"}</td>
                  <td className="py-2.5 pr-3 font-medium">{c.display_name}</td>
                  <td className="py-2.5 pr-3 text-center font-mono">{c.score != null ? Math.round(c.score) : "n/a"}</td>
                  <td className="py-2.5 pr-3"><RecBadge rec={c.recommendation} /></td>
                  <td className="py-2.5 pr-3">{STAGES.find((s) => s.id === c.stage)?.label}</td>
                  <td className="py-2.5 text-xs text-muted-foreground">
                    {c.knockout_passed === false ? `Knocked out: ${c.knockout_reasons.map(knockoutReason).join("; ")}` : c.summary}
                    {(flags?.get(c.id)?.length ?? 0) > 0 && <div className="mt-1 text-danger">⚑ {Array.from(new Set(flags!.get(c.id)!.map((f) => f.kind.replaceAll("_", " ")))).join(", ")}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {rubric && (
          <section className="border-t py-6">
            <h2 className="mb-3 font-semibold">Rubric v{rubric.version}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {rubric.criteria.map((c) => <li key={c.id} className="rounded-lg border p-3 text-sm"><div className="font-medium">{c.name} <span className="text-xs text-muted-foreground">· {KIND_LABEL[c.kind]} · weight {c.weight}</span></div><div className="text-xs text-muted-foreground">{c.description}</div></li>)}
            </ul>
          </section>
        )}
        <footer className="border-t pt-4 text-xs text-muted-foreground">Scores were produced by TalentScope from identity redacted CVs against the rubric above; every criterion score cites verbatim CV evidence. AI recommendations support the recruiter&apos;s decision; they never replace it.</footer>
      </article>
    </div>
  )
}
