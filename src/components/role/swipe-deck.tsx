"use client"

import {
  AlertTriangleIcon, BriefcaseIcon, CheckIcon, CircleHelpIcon, ClockIcon, FileBarChartIcon, HeartIcon,
  MapPinIcon, PartyPopperIcon, TargetIcon, Undo2Icon, XIcon,
} from "lucide-react"
import Link from "next/link"
import * as React from "react"
import { toast } from "sonner"

import { RecBadge, ScoreRing } from "@/components/app/score"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { db } from "@/lib/data"
import { type CheckStatus, SWIPE_THRESHOLD, buildDeck, knockoutRequirements, mustHaves, swipeDecision, years } from "@/lib/deck"
import type { Candidate, Job, RedFlag, Rubric, Scorecard, Stage } from "@/lib/types"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

type Decision = "shortlisted" | "rejected"

export function SwipeDeck({ job, candidates, scorecards, flags, rubric, onOpen, onScreen, canScreen }: {
  job: Job; candidates: Candidate[]; scorecards?: Map<string, Scorecard>; flags?: Map<string, RedFlag[]>
  rubric: Rubric | null | undefined; onOpen: (id: string) => void; onScreen: () => void; canScreen: boolean
}) {
  // decisions made here (for undo), and ids whose save is in flight so the card leaves instantly
  const [history, setHistory] = React.useState<{ id: string; stage: Decision; name: string }[]>([])
  const [pending, setPending] = React.useState<string[]>([])
  const [leaving, setLeaving] = React.useState<{ id: string; dir: 1 | -1 } | null>(null)
  const deck = buildDeck(candidates).filter((c) => !pending.includes(c.id))
  const top = deck[0]
  const shortlisted = candidates.filter((c) => c.stage === "shortlisted" || c.stage === "interview")
  const rejected = candidates.filter((c) => c.stage === "rejected")
  const unscreened = candidates.filter((c) => c.score == null && c.knockout_passed !== false).length
  const root = React.useRef<HTMLDivElement>(null)
  // take keyboard focus from the tab bar so ← / → swipe instead of switching tabs
  // (after the click that opened the tab has finished moving focus to the tab button)
  React.useEffect(() => {
    const t = setTimeout(() => root.current?.focus({ preventScroll: true }), 60)
    return () => clearTimeout(t)
  }, [])

  const decide = React.useCallback(async (c: Candidate, stage: Decision) => {
    setLeaving({ id: c.id, dir: stage === "shortlisted" ? 1 : -1 })
    await new Promise((r) => setTimeout(r, 220))
    setLeaving(null)
    setPending((p) => [...p, c.id])
    try {
      await db.moveCandidate(c.id, c.job_id, stage)
      setHistory((h) => [...h, { id: c.id, stage, name: c.display_name }])
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the decision")
    } finally {
      setPending((p) => p.filter((x) => x !== c.id))
    }
  }, [])

  const undo = React.useCallback(async () => {
    const last = history.at(-1)
    if (!last) return
    setHistory((h) => h.slice(0, -1))
    await db.moveCandidate(last.id, job.id, "new" as Stage)
    toast.message(`Undid ${last.stage === "shortlisted" ? "shortlist" : "reject"} for ${last.name}`)
  }, [history, job.id])

  // keyboard: ← reject · → shortlist · Backspace / Z undo · Enter open scorecard
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable || el.closest("[role=separator]"))) return
      // a visible sheet, dialog or the guide is open (closing ones linger with data-state=closed, and
      // pages Next keeps mounted for back navigation are hidden)
      const blocking = document.querySelectorAll<HTMLElement>('[role=dialog][data-state=open], [role=alertdialog][data-state=open], [aria-label^="Guide:"]')
      if ([...blocking].some((d) => d.checkVisibility?.() ?? d.offsetParent !== null)) return
      // tabs switch on click only (manual activation), so arrows always belong to the deck
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && top) {
        e.preventDefault()
        root.current?.focus({ preventScroll: true })
        decide(top, e.key === "ArrowRight" ? "shortlisted" : "rejected")
      }
      else if ((e.key === "Backspace" || e.key.toLowerCase() === "z") && history.length) { e.preventDefault(); undo() }
      else if (e.key === "Enter" && top) onOpen(top.id)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [top, history.length, decide, undo, onOpen])

  return (
    <div ref={root} tabIndex={-1} data-testid="swipe-deck" className="mx-auto flex max-w-2xl flex-col items-center outline-none">
      <div className="mb-3 flex w-full items-center justify-between text-xs text-muted-foreground">
        <span>{deck.length ? `${deck.length} to review` : "Queue empty"}</span>
        <span className="hidden sm:inline">← reject · → shortlist · Z undo · Enter opens the scorecard</span>
      </div>

      <div className="relative h-[400px] w-full sm:h-[330px]">
        {deck.length === 0 ? (
          <EmptyDeck unscreened={unscreened} onScreen={onScreen} canScreen={canScreen} shortlisted={shortlisted.length} jobId={job.id} />
        ) : (
          deck.slice(0, 3).reverse().map((c) => {
            const depth = deck.indexOf(c)
            return (
              <SwipeCard
                key={c.id} c={c} depth={depth} job={job} rubric={rubric} sc={scorecards?.get(c.id)} flags={flags?.get(c.id) ?? []}
                leaving={leaving?.id === c.id ? leaving.dir : 0}
                onDecide={(s) => decide(c, s)} onOpen={() => onOpen(c.id)}
              />
            )
          })
        )}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <Button size="icon" variant="outline" aria-label="Reject" disabled={!top} onClick={() => top && decide(top, "rejected")}
                className="size-14 rounded-full border-danger/40 text-danger hover:bg-danger/10 hover:text-danger"><XIcon className="size-6" /></Button>
        <Button size="icon" variant="outline" aria-label="Undo" disabled={!history.length} onClick={undo}
                className="size-11 rounded-full"><Undo2Icon className="size-4" /></Button>
        <Button size="icon" variant="outline" aria-label="Shortlist" disabled={!top} onClick={() => top && decide(top, "shortlisted")}
                className="size-14 rounded-full border-success/40 text-success hover:bg-success/10 hover:text-success"><HeartIcon className="size-6" /></Button>
      </div>

      <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
        <Tally title="Shortlisted" tone="success" people={shortlisted} onOpen={onOpen} />
        <Tally title="Rejected" tone="danger" people={rejected} onOpen={onOpen} />
      </div>
      {shortlisted.length > 0 && (
        <Button variant="outline" size="sm" className="mt-3" asChild>
          <Link href={`/app/roles/${job.id}/report`}><FileBarChartIcon className="size-4" />Shortlist report</Link>
        </Button>
      )}
    </div>
  )
}

function SwipeCard({ c, depth, job, rubric, sc, flags, leaving, onDecide, onOpen }: {
  c: Candidate; depth: number; job: Job; rubric: Rubric | null | undefined; sc?: Scorecard; flags: RedFlag[]
  leaving: 0 | 1 | -1; onDecide: (s: Decision) => void; onOpen: () => void
}) {
  const [dx, setDx] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const start = React.useRef<{ x: number; y: number } | null>(null)
  const isTop = depth === 0

  const x = leaving ? leaving * 700 : dx
  const rotate = x / 22
  const like = Math.max(0, Math.min(1, x / SWIPE_THRESHOLD))
  const nope = Math.max(0, Math.min(1, -x / SWIPE_THRESHOLD))
  const knock = knockoutRequirements(c, job.knockouts)
  const musts = mustHaves(rubric?.criteria, sc)
  const serious = flags.filter((f) => f.severity !== "low")

  return (
    <div
      role={isTop ? "group" : undefined}
      aria-label={isTop ? `Candidate card: ${c.display_name}` : undefined}
      data-testid={isTop ? "swipe-card" : undefined}
      className={cn("absolute inset-0 flex touch-pan-y flex-col overflow-hidden rounded-2xl border bg-card shadow-lg select-none",
                    isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none")}
      style={{
        transform: isTop
          ? `translateX(${x}px) rotate(${rotate}deg)`
          : `translateY(${depth * 12}px) scale(${1 - depth * 0.04})`,
        transition: dragging ? "none" : "transform .25s ease, opacity .25s ease",
        opacity: leaving ? 0 : depth > 1 ? 0.6 : 1,
        zIndex: 10 - depth,
      }}
      onPointerDown={(e) => {
        if (!isTop || (e.target as HTMLElement).closest("button,a")) return
        start.current = { x: e.clientX, y: e.clientY }
        setDragging(true)
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => { if (start.current) setDx(e.clientX - start.current.x) }}
      onPointerUp={() => {
        if (!start.current) return
        const moved = Math.abs(dx)
        start.current = null
        setDragging(false)
        const d = swipeDecision(dx)
        setDx(0)
        if (d) onDecide(d)
        else if (moved < 6) onOpen()
      }}
      onPointerCancel={() => { start.current = null; setDragging(false); setDx(0) }}
    >
      {/* swipe stamps */}
      <div className="pointer-events-none absolute top-6 left-6 z-10 -rotate-12 rounded-lg border-4 border-success px-3 py-1 text-2xl font-black tracking-wider text-success" style={{ opacity: like }}>SHORTLIST</div>
      <div className="pointer-events-none absolute top-6 right-6 z-10 rotate-12 rounded-lg border-4 border-danger px-3 py-1 text-2xl font-black tracking-wider text-danger" style={{ opacity: nope }}>REJECT</div>

      <div className="flex items-start gap-4 p-5 pb-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand">{initials(c.display_name)}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-lg font-semibold">{c.display_name}</span>
            <RecBadge rec={c.recommendation} />
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
            {c.facts?.current_title && <span className="flex min-w-0 items-center gap-1"><BriefcaseIcon className="size-3.5 shrink-0" /><span className="truncate">{c.facts.current_title}</span></span>}
            {c.facts?.location && <span className="flex items-center gap-1"><MapPinIcon className="size-3.5" />{c.facts.location}</span>}
          </div>
        </div>
        <div className="text-center">
          <ScoreRing score={c.score} size={56} />
          <div className="mt-0.5 text-[11px] text-muted-foreground">match</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-5">
        <Chip icon={BriefcaseIcon}>{years(c.facts?.years_experience)} total</Chip>
        <Chip icon={TargetIcon} title={sc?.relevant_summary ?? undefined}>{years(sc?.relevant_years)} relevant</Chip>
        <Chip icon={ClockIcon}>{c.facts?.notice_period_weeks != null ? `${c.facts.notice_period_weeks} wks notice` : "notice not stated"}</Chip>
        {serious.length > 0 ? <Chip icon={AlertTriangleIcon} tone="danger">{serious.length} red flag{serious.length === 1 ? "" : "s"}</Chip>
          : <Chip icon={CheckIcon} tone="success">no red flags</Chip>}
      </div>

      <div className="mt-3 flex-1 px-5">
        <div className="mb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Non negotiables</div>
        <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
          {[...knock, ...musts].slice(0, 6).map((k) => <Req key={k.label} status={k.status} label={k.label} detail={k.detail} />)}
          {knock.length + musts.length === 0 && <li className="text-xs text-muted-foreground">No hard requirements or must haves set.</li>}
        </ul>
      </div>

      <div className="flex items-center justify-between gap-3 border-t px-5 py-2.5 text-xs">
        <span className="min-w-0 truncate text-muted-foreground">
          {sc?.strengths[0] ? <><span className="font-medium text-success">+ </span>{sc.strengths[0]}</> : c.summary}
        </span>
        <button type="button" onClick={onOpen} className="shrink-0 font-medium text-brand hover:underline">Full scorecard →</button>
      </div>
    </div>
  )
}

function Chip({ icon: Icon, tone, title, children }: { icon: React.ComponentType<{ className?: string }>; tone?: "success" | "danger"; title?: string; children: React.ReactNode }) {
  return (
    <span title={title} className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                                      tone === "danger" ? "border-danger/30 bg-danger/10 text-danger" : tone === "success" ? "border-success/30 bg-success/10 text-success" : "bg-muted/40")}>
      <Icon className="size-3.5" />{children}
    </span>
  )
}

function Req({ status, label, detail }: { status: CheckStatus; label: string; detail?: string }) {
  const icon = status === "pass" ? <CheckIcon className="size-3.5 text-success" />
    : status === "fail" ? <XIcon className="size-3.5 text-danger" />
    : <CircleHelpIcon className="size-3.5 text-warning" />
  return (
    <li className="flex min-w-0 items-center gap-2" title={detail}>
      <span className="shrink-0">{icon}</span>
      <span className="truncate">{label}</span>

    </li>
  )
}

function Tally({ title, tone, people, onOpen }: { title: string; tone: "success" | "danger"; people: Candidate[]; onOpen: (id: string) => void }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-2 flex items-center justify-between text-sm font-medium">
        {title}<Badge variant="outline" className={tone === "success" ? "text-success" : "text-danger"}>{people.length}</Badge>
      </div>
      {people.length === 0 ? <p className="text-xs text-muted-foreground">None yet.</p> : (
        <ul className="space-y-1">
          {people.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onOpen(p.id)} className="flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1 text-left text-sm hover:bg-muted">
                <span className="truncate">{p.display_name}</span>
                <span className="font-mono text-xs text-muted-foreground">{p.score != null ? Math.round(p.score) : "—"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function EmptyDeck({ unscreened, onScreen, canScreen, shortlisted, jobId }: { unscreened: number; onScreen: () => void; canScreen: boolean; shortlisted: number; jobId: string }) {
  return (
    <div className="grid h-full place-items-center rounded-2xl border border-dashed p-8 text-center">
      <div>
        <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><PartyPopperIcon className="size-6" /></div>
        {unscreened > 0 ? (
          <>
            <div className="font-medium">{unscreened} candidate{unscreened === 1 ? "" : "s"} still to screen</div>
            <p className="mt-1 text-sm text-muted-foreground">Cards appear here once the agent has scored them.</p>
            <Button className="mt-4" onClick={onScreen} disabled={!canScreen}>Screen now</Button>
          </>
        ) : (
          <>
            <div className="font-medium">All caught up</div>
            <p className="mt-1 text-sm text-muted-foreground">Every screened candidate has a decision.{shortlisted ? " Draft invites from a candidate's scorecard, or open the report." : ""}</p>
            {shortlisted > 0 && <Button className="mt-4" variant="outline" asChild><Link href={`/app/roles/${jobId}/report`}>Open shortlist report</Link></Button>}
          </>
        )}
      </div>
    </div>
  )
}
