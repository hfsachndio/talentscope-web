"use client"
import { ArrowRightIcon, Loader2Icon, SparklesIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { agent } from "@/lib/agent"
import { supabaseBrowser } from "@/lib/supabase/client"

/** One click from the landing page to a working workspace: guest session (+ optional sample role). */
export function GuestStart({ sample = false, size = "lg", variant = "default", children }:
  { sample?: boolean; size?: "lg" | "default"; variant?: "default" | "outline"; children?: React.ReactNode }) {
  const router = useRouter()
  const [busy, setBusy] = React.useState(false)

  async function go() {
    setBusy(true)
    try {
      const sb = supabaseBrowser()
      const { data } = await sb.auth.getSession()
      if (!data.session) {
        const { error } = await sb.auth.signInAnonymously()
        if (error) throw error
      }
      if (sample) {
        const res = await agent.loadSample()
        router.push(`/app/roles/${res.job_id}?welcome=1`)
      } else {
        router.push("/app")
      }
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start a session")
      setBusy(false)
    }
  }

  return (
    <Button size={size} variant={variant} onClick={go} disabled={busy} className="gap-2">
      {busy ? <Loader2Icon className="size-4 animate-spin" /> : sample ? <SparklesIcon className="size-4" /> : null}
      {children ?? (sample ? "Try it with sample CVs" : "Start screening")}
      {!busy && !sample && <ArrowRightIcon className="size-4" />}
    </Button>
  )
}
