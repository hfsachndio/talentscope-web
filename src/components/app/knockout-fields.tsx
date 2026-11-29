"use client"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TagInput } from "@/components/app/tag-input"
import type { Knockouts } from "@/lib/types"

export function KnockoutFields({ value, onChange }: { value: Knockouts; onChange: (k: Knockouts) => void }) {
  const num = (v: string) => (v === "" ? null : Number(v))
  return (
    <div className="@container">
    <div className="grid gap-4 @sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="ko-years">Minimum years of experience</Label>
        <Input id="ko-years" type="number" min={0} step={0.5} value={value.min_years ?? ""} onChange={(e) => onChange({ ...value, min_years: num(e.target.value) })} placeholder="e.g. 2" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ko-notice">Maximum notice period (weeks)</Label>
        <Input id="ko-notice" type="number" min={0} value={value.max_notice_weeks ?? ""} onChange={(e) => onChange({ ...value, max_notice_weeks: num(e.target.value) })} placeholder="e.g. 8" />
      </div>
      <div className="space-y-1.5 @sm:col-span-2">
        <Label htmlFor="ko-skills">Required skills (all must appear)</Label>
        <TagInput id="ko-skills" value={value.required_skills ?? []} onChange={(v) => onChange({ ...value, required_skills: v })} placeholder="e.g. phonics, then press Enter" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ko-auth">Work authorisation (any of)</Label>
        <TagInput id="ko-auth" value={value.work_authorization ?? []} onChange={(v) => onChange({ ...value, work_authorization: v })} placeholder="e.g. united kingdom" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ko-langs">Languages (all required)</Label>
        <TagInput id="ko-langs" value={value.languages ?? []} onChange={(v) => onChange({ ...value, languages: v })} placeholder="e.g. english" />
      </div>
      <p className="text-xs text-muted-foreground @sm:col-span-2">All optional. Anything a CV doesn&apos;t state is marked “unverified”, never rejected automatically.</p>
    </div>
    </div>
  )
}
