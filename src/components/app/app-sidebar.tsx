"use client"
import { BrainIcon, BriefcaseIcon, LayoutDashboardIcon, PlusIcon, ShieldIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { AccountMenu } from "@/components/app/account-menu"
import { UsageMeter } from "@/components/app/usage-meter"
import { Logo } from "@/components/brand/logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useJobs } from "@/lib/data"
import { cn } from "@/lib/utils"

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname()
  const { data: jobs, isLoading } = useJobs()
  const item = (href: string, active: boolean) => cn(
    "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
    active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
  )
  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-14 items-center px-4"><Logo href="/app" /></div>
      <nav className="space-y-0.5 px-2">
        <Link href="/app" onClick={onNavigate} className={item("/app", path === "/app")}><LayoutDashboardIcon className="size-4" />Overview</Link>
        <Link href="/app/memory" onClick={onNavigate} className={item("/app/memory", path === "/app/memory")}><BrainIcon className="size-4" />Hiring memory</Link>
        <Link href="/admin" onClick={onNavigate} className={item("/admin", path.startsWith("/admin"))}><ShieldIcon className="size-4" />Admin</Link>
      </nav>
      <div className="mt-5 flex items-center justify-between px-4 pb-1.5">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Roles</span>
        <Button asChild variant="ghost" size="icon" className="size-6" aria-label="New role">
          <Link href="/app/roles/new" onClick={onNavigate}><PlusIcon className="size-3.5" /></Link>
        </Button>
      </div>
      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2">
          {isLoading && Array.from({ length: 3 }, (_, i) => <div key={i} className="mx-1 my-1 h-7 animate-pulse rounded bg-muted/60" />)}
          {jobs?.map((j) => {
            const href = `/app/roles/${j.id}`
            return (
              <Link key={j.id} href={href} onClick={onNavigate} className={item(href, path.startsWith(href))}>
                <BriefcaseIcon className="size-4 shrink-0" />
                <span className="truncate">{j.title}</span>
                <span className="ml-auto flex items-center gap-1">
                  {j.is_sample && <Badge variant="outline" className="h-4 px-1 text-[9px]">sample</Badge>}
                  <span className="font-mono text-[11px] tabular-nums">{j.candidates?.[0]?.count ?? 0}</span>
                </span>
              </Link>
            )
          })}
          {jobs && jobs.length === 0 && <p className="px-2.5 py-2 text-xs text-muted-foreground">No roles yet.</p>}
        </div>
      </ScrollArea>
      <div className="space-y-2 border-t p-3">
        <UsageMeter />
        <AccountMenu />
      </div>
    </div>
  )
}
