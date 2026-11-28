"use client"
import { Loader2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { KnockoutFields } from "@/components/app/knockout-fields"
import { PageHeader } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { db } from "@/lib/data"
import type { Knockouts } from "@/lib/types"

export default function NewRole() {
  const router = useRouter()
  const [ko, setKo] = React.useState<Knockouts>({ min_years: null, required_skills: [], max_notice_weeks: null, work_authorization: [] })
  const [busy, setBusy] = React.useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const description = String(f.get("description") || "").trim()
    if (description.length < 120) return toast.error("Paste a fuller job description (at least a few lines) so the agent can build a good rubric.")
    setBusy(true)
    try {
      const job = await db.createJob({
        title: String(f.get("title")).trim(), department: String(f.get("department") || "") || null,
        location: String(f.get("location") || "") || null, description, knockouts: ko,
      })
      router.push(`/app/roles/${job.id}?new=1`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the role")
      setBusy(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader title="New role" subtitle="The job description drives the rubric; knockouts are hard rules applied before any AI judgement." />
      <form onSubmit={submit} className="mx-auto grid max-w-3xl gap-6 p-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Role</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="title">Job title</Label><Input id="title" name="title" required maxLength={120} placeholder="Senior Backend Engineer" /></div>
            <div className="space-y-1.5"><Label htmlFor="department">Team / department</Label><Input id="department" name="department" placeholder="Platform" /></div>
            <div className="space-y-1.5"><Label htmlFor="location">Location</Label><Input id="location" name="location" placeholder="Remote (PKT ± 3h)" /></div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="description">Job description</Label>
              <Textarea id="description" name="description" required rows={12} placeholder="Paste the full job description: responsibilities, must-haves, nice-to-haves…" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Knockout rules</CardTitle>
            <CardDescription>Optional. Candidates failing these are rejected deterministically and never scored.</CardDescription>
          </CardHeader>
          <CardContent><KnockoutFields value={ko} onChange={setKo} /></CardContent>
        </Card>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy && <Loader2Icon className="size-4 animate-spin" />}Create role</Button>
        </div>
      </form>
    </div>
  )
}
