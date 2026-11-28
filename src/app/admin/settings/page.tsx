"use client"
import { LockIcon, SaveIcon } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { api } from "@/lib/agent"
import { type Settings, useSettings } from "@/lib/admin"

export default function SettingsPage() {
  const { data, mutate } = useSettings()
  const [edited, setForm] = React.useState<Settings | null>(null)
  const [busy, setBusy] = React.useState(false)
  const form = edited ?? data
  if (!form || !data) return <div className="p-6"><Skeleton className="h-96" /></div>
  const ro = data.read_only
  const dirty = ["chat_model", "fast_model", "temperature", "prompt_version", "guest_daily_runs", "user_daily_runs"].some((k) => form[k as keyof Settings] !== data[k as keyof Settings])

  async function save() {
    setBusy(true)
    try {
      const { chat_model, fast_model, temperature, prompt_version, guest_daily_runs, user_daily_runs } = form!
      const res = await api<{ changed: Record<string, unknown> }>("/v1/admin/settings", { method: "PUT", body: JSON.stringify({ chat_model, fast_model, temperature, prompt_version, guest_daily_runs, user_daily_runs }) })
      toast.success("Settings saved", { description: `${Object.keys(res.changed).length} change(s) recorded in the audit log. Applies to the next run without a redeploy.` })
      await mutate()
      setForm(null)
    } catch (e) { toast.error(e instanceof Error ? e.message : "Save failed") } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 p-6 lg:grid-cols-2">
      {ro && <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground lg:col-span-2"><LockIcon className="size-4" />Read-only: only admins can change models, prompts and limits.</div>}
      <Card>
        <CardHeader><CardTitle className="text-base">Models</CardTitle><CardDescription>The orchestrator uses the main model; high volume structured work and automatic overload fallback use the fast model.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          {(["chat_model", "fast_model"] as const).map((k) => (
            <div key={k} className="space-y-1.5">
              <Label>{k === "chat_model" ? "Main model" : "Fast / fallback model"}</Label>
              <Select disabled={ro} value={form[k]} onValueChange={(v) => setForm({ ...form, [k]: v })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{data.models.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ))}
          <div className="space-y-2">
            <div className="flex justify-between text-sm"><Label>Temperature</Label><span className="font-mono">{form.temperature.toFixed(2)}</span></div>
            <Slider disabled={ro} min={0} max={1} step={0.05} value={[form.temperature]} onValueChange={([v]) => setForm({ ...form, temperature: v })} />
            <p className="text-xs text-muted-foreground">Applies to the agent’s writing (plans, summaries, emails). Blind scoring and CV extraction always run at 0 so the same CV gets the same score.</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Prompt version</CardTitle><CardDescription>Versioned orchestrator prompts. Switch, then run the eval suite to compare.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(data.prompt_versions).map(([v, text]) => (
            <label key={v} className={`block cursor-pointer rounded-lg border p-3 ${form.prompt_version === v ? "border-brand bg-brand-soft/30" : ""}`}>
              <div className="flex items-center gap-2 text-sm font-medium">
                <input type="radio" name="pv" disabled={ro} checked={form.prompt_version === v} onChange={() => setForm({ ...form, prompt_version: v as "v1" | "v2" })} />
                {v} {v === "v2" ? "· structured workflow (current)" : "· minimal baseline"}
              </div>
              <pre className="mt-2 max-h-32 overflow-hidden font-mono text-[11px] whitespace-pre-wrap text-muted-foreground">{text}…</pre>
            </label>
          ))}
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle className="text-base">Usage limits</CardTitle><CardDescription>Agent runs per rolling 24h. Protects the shared free tier model quota from abuse.</CardDescription></CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          {(["guest_daily_runs", "user_daily_runs"] as const).map((k) => (
            <div key={k} className="space-y-2">
              <div className="flex justify-between text-sm"><Label>{k === "guest_daily_runs" ? "Guests" : "Signed in users"}</Label><span className="font-mono">{form[k]}</span></div>
              <Slider disabled={ro} min={0} max={k === "guest_daily_runs" ? 100 : 300} step={1} value={[form[k]]} onValueChange={([v]) => setForm({ ...form, [k]: v })} />
            </div>
          ))}
        </CardContent>
      </Card>
      {!ro && <div className="flex justify-end lg:col-span-2"><Button onClick={save} disabled={!dirty || busy}><SaveIcon className="size-4" />Save changes</Button></div>}
    </div>
  )
}
