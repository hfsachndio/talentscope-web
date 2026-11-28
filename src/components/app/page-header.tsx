import { ThemeToggle } from "@/components/brand/theme-toggle"
import { cn } from "@/lib/utils"

export function PageHeader({ title, subtitle, actions, className }:
  { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4 border-b px-6 py-4", className)}>
      <div className="min-w-0">
        <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>}
      </div>
      <div className="flex items-center gap-2">{actions}<span className="hidden lg:block"><ThemeToggle /></span></div>
    </div>
  )
}
