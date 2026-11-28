import { Badge } from "@/components/ui/badge"
import { REC, scoreStroke, scoreTone } from "@/lib/format"
import type { Recommendation } from "@/lib/types"
import { cn } from "@/lib/utils"

export function ScoreRing({ score, size = 44, className }: { score: number | null; size?: number; className?: string }) {
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const pct = score == null ? 0 : Math.max(0, Math.min(100, score)) / 100
  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }}
         aria-label={score == null ? "Not screened" : `Score ${score} of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" className="stroke-muted" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" strokeLinecap="round"
                stroke={scoreStroke(score)} strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
                style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <span className={cn("absolute font-mono text-[13px] font-semibold tabular-nums", scoreTone(score))}>
        {score == null ? "n/a" : Math.round(score)}
      </span>
    </div>
  )
}

export function RecBadge({ rec, className }: { rec: Recommendation | null; className?: string }) {
  if (!rec) return <Badge variant="outline" className={cn("text-muted-foreground", className)}>Not screened</Badge>
  return <Badge variant="outline" className={cn("font-medium", REC[rec].tone, className)}>{REC[rec].label}</Badge>
}

export function Dots({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cn("size-1.5 rounded-full", i < value ? "bg-brand" : "bg-muted-foreground/25")} />
      ))}
    </span>
  )
}
