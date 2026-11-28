"use client"
import { ArrowRightIcon, BriefcaseIcon, FileTextIcon, PlusIcon, SparklesIcon, UsersIcon } from "lucide-react"
import Link from "next/link"

import { GuestStart } from "@/components/app/guest-start"
import { PageHeader } from "@/components/app/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { type JobSummary, useJobs } from "@/lib/data"

export default function Overview() {
  const { data: jobs, isLoading } = useJobs()
  const samplesLoaded = jobs?.filter((j) => j.sample_key && j.sample_key !== "legacy-ai").length ?? 0
  return (
    <div className="h-full overflow-y-auto">
      <PageHeader title="Overview" subtitle="Your open roles and where each stands."
                  actions={<Button asChild size="sm"><Link href="/app/roles/new"><PlusIcon className="size-4" />New role</Link></Button>} />
      <div className="mx-auto max-w-5xl p-6">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">{[0, 1].map((i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-muted/60" />)}</div>
        ) : jobs && jobs.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {jobs.map((j) => (
              <Link key={j.id} href={`/app/roles/${j.id}`} className="group">
                <Card className="h-full transition-colors group-hover:border-brand/40">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <BriefcaseIcon className="size-4 text-brand" />
                      <CardTitle className="truncate text-base">{j.title}</CardTitle>
                      {j.is_sample && <Badge variant="outline" className="ml-auto">sample</Badge>}
                    </div>
                    <CardDescription className="line-clamp-2">{[j.department, j.location].filter(Boolean).join(" · ") || "—"}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <RoleStats cands={j.candidates ?? []} />
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5"><UsersIcon className="size-4" />{j.candidates?.length ?? 0} candidates</span>
                      <span className="flex items-center gap-1 group-hover:text-foreground">Open <ArrowRightIcon className="size-3.5" /></span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
            {samplesLoaded < 3 && (
              <Card className="border-dashed">
                <CardHeader><CardTitle className="text-base">Want a demo dataset?</CardTitle>
                  <CardDescription>Load a sample role — customer success, ICU nursing or accounting — each with five fictional CVs.</CardDescription></CardHeader>
                <CardContent><GuestStart sample size="default" variant="outline">Load a sample role</GuestStart></CardContent>
              </Card>
            )}
          </div>
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  )
}

function RoleStats({ cands }: { cands: JobSummary["candidates"] }) {
  const screened = cands.filter((c) => c.score != null).length
  const review = cands.filter((c) => c.score != null && c.stage === "new" && c.knockout_passed !== false).length
  const shortlisted = cands.filter((c) => c.stage === "shortlisted" || c.stage === "interview").length
  return (
    <div className="grid grid-cols-3 gap-2 text-center">
      {[["Screened", screened, ""], ["To review", review, review ? "text-brand" : ""], ["Shortlisted", shortlisted, shortlisted ? "text-success" : ""]].map(([l, v, tone]) => (
        <div key={l as string} className="rounded-lg border bg-muted/30 py-2">
          <div className={`font-mono text-lg font-semibold tabular-nums ${tone}`}>{v}</div>
          <div className="text-[11px] text-muted-foreground">{l}</div>
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="mx-auto max-w-3xl py-10 text-center">
      <div className="mx-auto mb-5 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><SparklesIcon className="size-6" /></div>
      <h2 className="text-2xl font-semibold tracking-tight">Let&apos;s screen your first role</h2>
      <p className="mx-auto mt-2 max-w-lg text-muted-foreground">TalentScope works for any job. Start from a sample to see the whole workflow in a minute, or paste your own job description.</p>
      <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
        <Card className="border-brand/30 bg-brand-soft/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><SparklesIcon className="size-4 text-brand" />Sample roles</CardTitle>
            <CardDescription>Customer Success Manager, ICU Registered Nurse or Senior Accountant — five fictional CVs each, with keyword-stuffers, overlapping dates and knockout failures.</CardDescription>
          </CardHeader>
          <CardContent><GuestStart sample size="default">Choose a sample role</GuestStart></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><FileTextIcon className="size-4" />Your own role</CardTitle>
            <CardDescription>Paste a job description, set hard requirements, then upload PDF or DOCX CVs.</CardDescription>
          </CardHeader>
          <CardContent><Button asChild variant="outline"><Link href="/app/roles/new"><PlusIcon className="size-4" />Create a role</Link></Button></CardContent>
        </Card>
      </div>
    </div>
  )
}
