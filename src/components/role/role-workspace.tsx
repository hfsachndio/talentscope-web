"use client"

import {
  CheckIcon, ClipboardListIcon, FileBarChartIcon, Loader2Icon, MoreHorizontalIcon, PanelRightOpenIcon, PlayIcon,
  RefreshCwIcon, Trash2Icon, UploadIcon, WandSparklesIcon,
} from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { AgentConsole } from "@/components/agent/agent-console"
import { ThemeToggle } from "@/components/brand/theme-toggle"
import { ActivityPanel } from "@/components/role/activity-panel"
import { AskPanel } from "@/components/role/ask-panel"
import { CandidateSheet } from "@/components/role/candidate-sheet"
import { CandidateTable } from "@/components/role/candidate-table"
import { CompareView } from "@/components/role/compare-view"
import { PipelineBoard } from "@/components/role/pipeline-board"
import { RubricPanel } from "@/components/role/rubric-panel"
import { UploadDialog } from "@/components/role/upload-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AgentRunProvider, useAgentRun, useRefreshOnAgent } from "@/hooks/use-agent-run"
import { useMediaQuery } from "@/hooks/use-media"
import { agent } from "@/lib/agent"
import { refreshJob, useCandidates, useJob, useJobFlags, useRubric, useScorecards } from "@/lib/data"
import { cn } from "@/lib/utils"

export function RoleWorkspace({ jobId }: { jobId: string }) {
  return (
    <AgentRunProvider jobId={jobId}>
      <Workspace jobId={jobId} />
    </AgentRunProvider>
  )
}

function Workspace({ jobId }: { jobId: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const { data: job, error } = useJob(jobId)
  const { data: rubric } = useRubric(jobId)
  const { data: candidates } = useCandidates(jobId)
  const { data: scorecards } = useScorecards(jobId)
  const { data: flags } = useJobFlags(jobId)
  const { start, busy, view } = useAgentRun()
  const [tab, setTab] = React.useState("candidates")
  const [open, setOpen] = React.useState<string | null>(null)
  const [upload, setUpload] = React.useState(false)
  const [consoleOpen, setConsoleOpen] = React.useState(true)
  const [mobileConsole, setMobileConsole] = React.useState(false)
  useRefreshOnAgent(() => refreshJob(jobId))

  const unscreened = (candidates ?? []).filter((c) => c.knockout_passed !== false && !c.screened_at).length
  const screened = (candidates ?? []).filter((c) => c.screened_at).length
  const total = candidates?.length ?? 0

  // first visit to a new role → offer the rubric right away
  const nudged = React.useRef(false)
  React.useEffect(() => {
    if (nudged.current || !job || rubric === undefined) return
    nudged.current = true
    if (params.get("welcome")) toast.message("Sample role loaded", { description: "Step 1: build the rubric — then screen. Watch the console on the right." })
    if (params.get("new") && !rubric) toast.message("Role created", { description: "Generate a rubric from your JD, then upload CVs." })
  }, [job, rubric, params])

  // on small screens the console slides in automatically while a run is active (until dismissed)
  const [dismissedRun, setDismissedRun] = React.useState<number | null>(null)
  const active = view.status === "running" || view.status === "interrupted"
  const desktop = useMediaQuery("(min-width: 1024px)", true)
  const consoleSheetOpen = !desktop && (mobileConsole || (active && dismissedRun !== view.startedAt))

  if (error) return <div className="grid h-full place-items-center p-6 text-sm text-muted-foreground">Role not found or you don&apos;t have access. <Link className="text-brand" href="/app">Back</Link></div>

  const steps = [
    { label: "Rubric", done: Boolean(rubric) },
    { label: "CVs", done: total > 0 },
    { label: "Screen", done: screened > 0 && unscreened === 0 },
    { label: "Decide", done: (candidates ?? []).some((c) => c.stage === "interview") },
  ]
  const primary = !rubric
    ? { label: "Build rubric", icon: WandSparklesIcon, run: () => start("rubric") }
    : total === 0
      ? { label: "Upload CVs", icon: UploadIcon, run: () => setUpload(true) }
      : unscreened > 0
        ? { label: `Screen ${unscreened} candidate${unscreened === 1 ? "" : "s"}`, icon: PlayIcon, run: () => start("screen") }
        : { label: "Re-screen all", icon: RefreshCwIcon, run: () => start("screen", "Re-screen every candidate who passed knockouts, including those already screened, using the current rubric.") }

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* header */}
        <div className="border-b px-6 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              {job ? (
                <>
                  <div className="flex items-center gap-2">
                    <h1 className="truncate text-xl font-semibold tracking-tight">{job.title}</h1>
                    {job.is_sample && <Badge variant="outline">sample · fictional CVs</Badge>}
                  </div>
                  <div className="mt-0.5 text-sm text-muted-foreground">{[job.department, job.location, `${total} candidates`, rubric ? `rubric v${rubric.version}` : "no rubric yet"].filter(Boolean).join(" · ")}</div>
                </>
              ) : <Skeleton className="h-10 w-64" />}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setUpload(true)}><UploadIcon className="size-4" /><span className="hidden sm:inline">Upload CVs</span></Button>
              <Button size="sm" onClick={primary.run} disabled={busy || !job} className="bg-brand text-brand-foreground hover:bg-brand/90">
                {busy ? <Loader2Icon className="size-4 animate-spin" /> : <primary.icon className="size-4" />}{primary.label}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="More actions"><MoreHorizontalIcon className="size-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem disabled={busy} onSelect={() => start("rubric")}><WandSparklesIcon className="size-4" />{rubric ? "Revise rubric with agent" : "Build rubric"}</DropdownMenuItem>
                  <DropdownMenuItem disabled={busy || !rubric || total === 0} onSelect={() => start("screen")}><PlayIcon className="size-4" />Screen unscreened</DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href={`/app/roles/${jobId}/report`}><FileBarChartIcon className="size-4" />Shortlist report (PDF/CSV)</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={async () => {
                    if (!confirm("Delete this role, its candidates and their CV files? This cannot be undone.")) return
                    await agent.deleteJob(jobId); refreshJob(jobId); toast.success("Role deleted"); router.push("/app")
                  }}><Trash2Icon className="size-4" />Delete role</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileConsole(true)} aria-label="Open console"><PanelRightOpenIcon className="size-4" /></Button>
              {!consoleOpen && <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={() => setConsoleOpen(true)} aria-label="Show console"><PanelRightOpenIcon className="size-4" /></Button>}
              <span className="hidden xl:block"><ThemeToggle /></span>
            </div>
          </div>
          {/* workflow stepper */}
          <ol className="mt-4 flex items-center gap-1 overflow-x-auto pb-3 text-xs">
            {steps.map((s, i) => {
              const current = !s.done && steps.slice(0, i).every((x) => x.done)
              return (
                <li key={s.label} className="flex items-center gap-1">
                  <span className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1 whitespace-nowrap",
                                      s.done ? "border-success/30 bg-success/10 text-success" : current ? "border-brand/40 bg-brand-soft text-foreground" : "text-muted-foreground")}>
                    {s.done ? <CheckIcon className="size-3" /> : <span className="font-mono">{i + 1}</span>}{s.label}
                  </span>
                  {i < steps.length - 1 && <span className="h-px w-5 bg-border" />}
                </li>
              )
            })}
          </ol>
        </div>

        {/* body */}
        <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1 gap-0">
          <div className="border-b px-6">
            <TabsList className="h-11 gap-1 rounded-none bg-transparent p-0">
              {[["candidates", "Candidates"], ["pipeline", "Pipeline"], ["compare", "Compare"], ["ask", "Ask the pool"], ["rubric", "Rubric & rules"], ["activity", "Activity"]].map(([v, l]) => (
                <TabsTrigger key={v} value={v} className="h-11 flex-none rounded-none border-0 border-b-2 border-transparent px-3 data-[state=active]:border-brand data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent">{l}</TabsTrigger>
              ))}
            </TabsList>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <TabsContent value="candidates" className="mt-0">
              {!candidates ? <Skeleton className="h-72" /> : candidates.length === 0 ? (
                <EmptyCandidates onUpload={() => setUpload(true)} hasRubric={Boolean(rubric)} onRubric={() => start("rubric")} busy={busy} />
              ) : <CandidateTable candidates={candidates} scorecards={scorecards} flags={flags} rubric={rubric} onOpen={setOpen} />}
            </TabsContent>
            <TabsContent value="pipeline" className="mt-0"><PipelineBoard candidates={candidates ?? []} onOpen={setOpen} /></TabsContent>
            <TabsContent value="compare" className="mt-0"><CompareView candidates={candidates ?? []} scorecards={scorecards} rubric={rubric} /></TabsContent>
            <TabsContent value="ask" className="mt-0"><AskPanel /></TabsContent>
            <TabsContent value="rubric" className="mt-0">{job && <RubricPanel job={job} rubric={rubric} />}</TabsContent>
            <TabsContent value="activity" className="mt-0"><ActivityPanel jobId={jobId} /></TabsContent>
          </div>
        </Tabs>
      </div>

      {consoleOpen && <aside className="hidden w-[400px] shrink-0 border-l border-console-border lg:block xl:w-[440px]"><AgentConsole onClose={() => setConsoleOpen(false)} /></aside>}
      <Sheet open={consoleSheetOpen} onOpenChange={(o) => { setMobileConsole(o); if (!o) setDismissedRun(view.startedAt) }}>
        <SheetContent side="right" className="w-full border-console-border bg-console p-0 sm:max-w-md lg:hidden">
          <SheetTitle className="sr-only">Agent console</SheetTitle>
          <AgentConsole />
        </SheetContent>
      </Sheet>

      <CandidateSheet id={open} onClose={() => setOpen(null)} rubric={rubric} scorecard={open ? scorecards?.get(open) : undefined} />
      <UploadDialog jobId={jobId} sampleKey={job?.sample_key ?? null} open={upload} onOpenChange={setUpload} />
    </div>
  )
}

function EmptyCandidates({ onUpload, hasRubric, onRubric, busy }: { onUpload: () => void; hasRubric: boolean; onRubric: () => void; busy: boolean }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-dashed p-10 text-center">
      <div className="mx-auto mb-3 grid size-10 place-items-center rounded-xl bg-brand-soft text-brand"><ClipboardListIcon className="size-5" /></div>
      <div className="font-medium">No candidates yet</div>
      <p className="mt-1 text-sm text-muted-foreground">{hasRubric ? "Your rubric is ready. Upload PDF or DOCX CVs to start screening." : "Start by letting the agent build a rubric from the job description, then upload CVs."}</p>
      <div className="mt-5 flex justify-center gap-2">
        {!hasRubric && <Button onClick={onRubric} disabled={busy}><WandSparklesIcon className="size-4" />Build rubric</Button>}
        <Button variant={hasRubric ? "default" : "outline"} onClick={onUpload}><UploadIcon className="size-4" />Upload CVs</Button>
      </div>
    </div>
  )
}
