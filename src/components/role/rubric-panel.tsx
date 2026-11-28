"use client"
import { BotIcon, Loader2Icon, PlusIcon, SaveIcon, Trash2Icon, UserIcon, WandSparklesIcon } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { KnockoutFields } from "@/components/app/knockout-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { useAgentRun } from "@/hooks/use-agent-run"
import { agent } from "@/lib/agent"
import { db, refreshJob } from "@/lib/data"
import { ago } from "@/lib/format"
import type { Criterion, Job, Knockouts, Rubric } from "@/lib/types"

export function RubricPanel({ job, rubric }: { job: Job; rubric: Rubric | null | undefined }) {
  const { start, busy } = useAgentRun()
  // local edits shadow server state until saved; null = show what's in the database
  const [editedRows, setEditedRows] = React.useState<Criterion[] | null>(null)
  const [editedKo, setKo] = React.useState<Knockouts | null>(null)
  const [saving, setSaving] = React.useState(false)
  const rows = editedRows ?? rubric?.criteria ?? []
  const ko = editedKo ?? job.knockouts ?? {}
  const setRows = (fn: (r: Criterion[]) => Criterion[]) => setEditedRows(fn(rows))
  const dirty = JSON.stringify(rows) !== JSON.stringify(rubric?.criteria ?? [])
  const totalWeight = rows.filter((r) => r.kind !== "red_flag").reduce((a, r) => a + r.weight, 0)

  const update = (i: number, patch: Partial<Criterion>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)))

  async function saveRubric() {
    if (!rows.some((r) => r.kind === "must")) return toast.error("Keep at least one must-have criterion.")
    setSaving(true)
    try {
      await db.saveRubric(job.id, rows.map((r) => ({ ...r, id: r.id || r.name.toLowerCase().replace(/\W+/g, "_").slice(0, 40) })), rubric?.version ?? 0)
      setEditedRows(null)
      toast.success("Rubric saved as a new version", { description: "Re-screen candidates to apply it." })
    } catch (e) { toast.error(e instanceof Error ? e.message : "Save failed") } finally { setSaving(false) }
  }

  async function saveKnockouts() {
    setSaving(true)
    try {
      await db.updateJob(job.id, { knockouts: ko })
      await agent.reapplyKnockouts(job.id)
      refreshJob(job.id)
      setKo(null)
      toast.success("Knockout rules saved and re-applied to every candidate")
    } catch (e) { toast.error(e instanceof Error ? e.message : "Save failed") } finally { setSaving(false) }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              Scoring rubric
              {rubric && <Badge variant="outline" className="gap-1 font-normal">{rubric.created_by === "agent" ? <BotIcon className="size-3" /> : <UserIcon className="size-3" />}v{rubric.version} · {ago(rubric.created_at)}</Badge>}
            </CardTitle>
            <CardDescription>Weighted criteria the blind scorer applies to every CV. Edits save as a new version — scorecards record which version they used.</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => start("rubric")}>
              {busy ? <Loader2Icon className="size-4 animate-spin" /> : <WandSparklesIcon className="size-4" />}{rubric ? "Ask agent to revise" : "Generate with agent"}
            </Button>
            {dirty && <Button size="sm" onClick={saveRubric} disabled={saving}><SaveIcon className="size-4" />Save v{(rubric?.version ?? 0) + 1}</Button>}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.length === 0 && <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">No rubric yet. Let the rubric-builder sub-agent draft one from the job description.</div>}
          {rows.map((r, i) => (
            <div key={i} className="grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_150px_150px_auto]">
              <div className="space-y-1.5">
                <Input value={r.name} onChange={(e) => update(i, { name: e.target.value })} className="h-8 font-medium" />
                <Textarea value={r.description} onChange={(e) => update(i, { description: e.target.value })} rows={2} className="min-h-0 text-sm" />
                {r.signals && r.signals.length > 0 && <div className="flex flex-wrap gap-1">{r.signals.map((s) => <Badge key={s} variant="secondary" className="font-normal">{s}</Badge>)}</div>}
              </div>
              <div className="space-y-1.5">
                <div className="text-xs text-muted-foreground">Type</div>
                <Select value={r.kind} onValueChange={(v) => update(i, { kind: v as Criterion["kind"] })}>
                  <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="must">Must-have</SelectItem><SelectItem value="nice">Nice-to-have</SelectItem><SelectItem value="red_flag">Red flag</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground"><span>Weight</span><span className="font-mono">{r.weight}</span></div>
                <Slider min={1} max={5} step={1} value={[r.weight]} onValueChange={([v]) => update(i, { weight: v })} />
                {r.kind !== "red_flag" && totalWeight > 0 && <div className="text-[11px] text-muted-foreground">{Math.round((r.weight / totalWeight) * 100)}% of score</div>}
              </div>
              <Button variant="ghost" size="icon" className="self-start" aria-label="Remove criterion" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><Trash2Icon className="size-4" /></Button>
            </div>
          ))}
          {rows.length > 0 && rows.length < 10 && (
            <Button variant="outline" size="sm" onClick={() => setRows((x) => [...x, { id: "", name: "New criterion", description: "", weight: 3, kind: "nice", signals: [] }])}>
              <PlusIcon className="size-4" />Add criterion
            </Button>
          )}
        </CardContent>
      </Card>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Knockout rules</CardTitle>
            <CardDescription>Deterministic, applied identically to everyone before any AI judgement.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <KnockoutFields value={ko} onChange={setKo} />
            <Button size="sm" onClick={saveKnockouts} disabled={saving} className="w-full">Save & re-apply</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Job description</CardTitle></CardHeader>
          <CardContent><p className="max-h-72 overflow-y-auto text-sm whitespace-pre-wrap text-muted-foreground">{job.description}</p></CardContent>
        </Card>
      </div>
    </div>
  )
}
