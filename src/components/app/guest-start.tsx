"use client"
import { ArrowRightIcon, BriefcaseBusinessIcon, CalculatorIcon, HeartPulseIcon, Loader2Icon, SparklesIcon, LayersIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { agent } from "@/lib/agent"
import { SAMPLE_ROLES } from "@/lib/samples"
import { supabaseBrowser } from "@/lib/supabase/client"

const ICONS: Record<string, React.ElementType> = {
  "customer-success": BriefcaseBusinessIcon, "icu-nurse": HeartPulseIcon, "senior-accountant": CalculatorIcon,
}

async function ensureSession() {
  const sb = supabaseBrowser()
  const { data } = await sb.auth.getSession()
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously()
    if (error) throw error
  }
}

/**
 * One click from anywhere to a working workspace: guest session (+ optional sample role picker).
 * TalentScope is job-agnostic, so the sample picker offers roles from three different fields.
 */
export function GuestStart({ sample = false, size = "lg", variant = "default", children }:
  { sample?: boolean; size?: "lg" | "default"; variant?: "default" | "outline"; children?: React.ReactNode }) {
  const router = useRouter()
  const [busy, setBusy] = React.useState<string | null>(null)
  const [picker, setPicker] = React.useState(false)

  async function start(role?: string) {
    setBusy(role ?? "blank")
    try {
      await ensureSession()
      const dest = role === "demo" ? `/app/roles/${(await agent.loadDemo()).open}?welcome=1`
        : role ? `/app/roles/${(await agent.loadSample(role)).job_id}?welcome=1` : "/app"
      // Next keeps the previous page mounted (hidden) for back navigation: close the modal first so it
      // doesn't stay "open" behind the workspace (it would trap keys and hide content from screen readers)
      setPicker(false)
      setBusy(null)
      router.push(dest)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start a session")
      setBusy(null)
    }
  }

  return (
    <>
      <Button size={size} variant={variant} onClick={() => (sample ? setPicker(true) : start())} disabled={busy !== null} className="gap-2">
        {busy === "blank" ? <Loader2Icon className="size-4 animate-spin" /> : sample ? <SparklesIcon className="size-4" /> : null}
        {children ?? (sample ? "Try it with sample CVs" : "Start screening")}
        {busy === null && !sample && <ArrowRightIcon className="size-4" />}
      </Button>
      {sample && (
        <Dialog open={picker} onOpenChange={(o) => busy === null && setPicker(o)}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Pick a sample role</DialogTitle>
              <DialogDescription>
                TalentScope works for any job description. Each sample has five fictional CVs with deliberate edge
                cases. You get a private guest workspace — no signup.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2.5">
              <button onClick={() => start("demo")} disabled={busy !== null} data-sample="demo"
                      className="group flex items-start gap-3 rounded-xl border border-brand/40 bg-brand-soft/30 p-3.5 text-left transition-colors hover:border-brand hover:bg-brand-soft/50 disabled:opacity-60">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand text-brand-foreground">
                  {busy === "demo" ? <Loader2Icon className="size-5 animate-spin" /> : <LayersIcon className="size-5" />}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">Full demo workspace</span>
                    <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] text-brand-foreground">best for a tour</span>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">Four roles, one at every step: a job description waiting for its rubric, CVs waiting to be screened, screened candidates ready to swipe, and a finished shortlist with an approved email.</span>
                </span>
              </button>
              <div className="pt-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Or start from one sample role</div>
              {SAMPLE_ROLES.map((r) => {
                const Icon = ICONS[r.key] ?? BriefcaseBusinessIcon
                return (
                  <button key={r.key} onClick={() => start(r.key)} disabled={busy !== null} data-sample={r.key}
                          className="group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors hover:border-brand/50 hover:bg-brand-soft/30 disabled:opacity-60">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                      {busy === r.key ? <Loader2Icon className="size-5 animate-spin" /> : <Icon className="size-5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="font-medium">{r.title}</span>
                        <span className="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">{r.domain}</span>
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">{r.blurb}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-muted-foreground">Prefer your own? Close this and use <b>Start with your own role</b> to paste any job description.</p>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
