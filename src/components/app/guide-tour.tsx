"use client"

import { ArrowLeftIcon, ArrowRightIcon, XIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"

export interface TourStep { target?: string; title: string; body: string }

export const WORKSPACE_TOUR: TourStep[] = [
  { title: "Welcome to TalentScope 👋", body: "An AI agent that screens CVs for any job. It never sees names or demographics, and it quotes the CV for every score. Here's a 30-second tour." },
  { target: "primary", title: "Your next step, always here", body: "This button walks you through the flow: build the rubric → upload CVs → screen → review the cards." },
  { target: "tab-rubric", title: "Rubric & rules", body: "Weighted criteria the AI scores against, plus hard requirements (years, skills, notice, languages) checked by code. Edit anything." },
  { target: "tab-candidates", title: "Candidates", body: "Every CV ranked by match score. Click a row to see the full scorecard, with a quote from the CV for every score." },
  { target: "tab-review", title: "Shortlist by swiping", body: "One card per candidate: experience, match score and non-negotiables. Swipe right (→) to shortlist, left (←) to reject. Z undoes." },
  { target: "tab-ask", title: "Ask the agent", body: "Ask questions about your pool, or ask for an invite or rejection email. Emails wait for your approval before they're saved." },
  { target: "console", title: "Watch it work", body: "The agent console streams the plan, every tool call and every sub-agent live, with time and cost. Approvals appear here too." },
  { title: "You're set", body: "Reopen this tour anytime from the ? button at the top of the page." },
]

const PAD = 6
const CARD_W = 340

export function useTour(key: string) {
  const storageKey = `ts:tour:${key}`
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => {
    let seen = true
    try { seen = localStorage.getItem(storageKey) === "done" } catch { /* storage blocked: skip the tour */ }
    if (!seen) {
      const t = setTimeout(() => setOpen(true), 700)
      return () => clearTimeout(t)
    }
  }, [storageKey])
  const close = React.useCallback(() => {
    setOpen(false)
    try { localStorage.setItem(storageKey, "done") } catch { /* ignore */ }
  }, [storageKey])
  return { open, start: () => setOpen(true), close }
}

/** Render only while open (`{open && <GuideTour …/>}`) so each run starts at step 1. */
export function GuideTour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const open = true
  const [i, setI] = React.useState(0)
  const [rect, setRect] = React.useState<DOMRect | null>(null)
  const step = steps[i]

  React.useLayoutEffect(() => {
    if (!open) return
    const measure = () => {
      const el = step?.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null
      const r = el?.getBoundingClientRect()
      setRect(r && r.width > 0 && r.height > 0 ? r : null)
    }
    measure()
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", measure, true)
    return () => { window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true) }
  }, [open, step])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (i < steps.length - 1) setI(i + 1); else onClose() }
      else if (e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); setI(Math.max(0, i - 1)) }
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [open, i, steps.length, onClose])

  if (!open || !step) return null

  // place the card beside the highlighted element, inside the viewport
  const vw = typeof window === "undefined" ? 1200 : window.innerWidth
  const vh = typeof window === "undefined" ? 800 : window.innerHeight
  let style: React.CSSProperties = { left: "50%", top: "50%", transform: "translate(-50%, -50%)" }
  if (rect) {
    const w = Math.min(CARD_W, vw - 24)
    if (rect.height > vh * 0.5) {
      // tall panel (the console): sit beside it
      const left = rect.left > w + 26 ? rect.left - w - 14 : Math.min(rect.right + 14, vw - w - 12)
      style = { left, top: Math.max(12, rect.top + 24), width: w }
    } else {
      const below = rect.bottom + 14
      const left = Math.min(Math.max(12, rect.left + rect.width / 2 - w / 2), vw - w - 12)
      style = { left, top: below + 200 < vh ? below : Math.max(12, rect.top - 214), width: w }
    }
  }

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={`Guide: ${step.title}`}>
      {rect ? (
        <div className="pointer-events-none absolute rounded-lg ring-2 ring-brand transition-all duration-200"
             style={{ left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2,
                      boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }} />
      ) : <div className="absolute inset-0 bg-black/55" />}
      <div className="absolute rounded-xl border bg-popover p-5 text-popover-foreground shadow-2xl" style={{ width: CARD_W, maxWidth: "calc(100vw - 24px)", ...style }}>
        <button type="button" onClick={onClose} aria-label="Close guide" className="absolute top-3 right-3 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><XIcon className="size-4" /></button>
        <div className="pr-6 font-semibold">{step.title}</div>
        <p className="mt-1.5 text-sm text-muted-foreground">{step.body}</p>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1">{steps.map((_, j) => <span key={j} className={j === i ? "h-1.5 w-4 rounded-full bg-brand" : "size-1.5 rounded-full bg-muted-foreground/30"} />)}</div>
          <div className="flex gap-2">
            {i === 0 ? <Button size="sm" variant="ghost" onClick={onClose}>Skip</Button>
              : <Button size="sm" variant="ghost" onClick={() => setI(i - 1)}><ArrowLeftIcon className="size-4" />Back</Button>}
            {i < steps.length - 1
              ? <Button size="sm" onClick={() => setI(i + 1)}>Next<ArrowRightIcon className="size-4" /></Button>
              : <Button size="sm" onClick={onClose}>Start</Button>}
          </div>
        </div>
      </div>
    </div>
  )
}
