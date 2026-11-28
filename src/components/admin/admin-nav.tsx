"use client"
import { EyeIcon, ShieldIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import useSWR from "swr"

import { ThemeToggle } from "@/components/brand/theme-toggle"
import { agent } from "@/lib/agent"
import { cn } from "@/lib/utils"

const LINKS = [["/admin", "Health"], ["/admin/runs", "Run explorer"], ["/admin/evals", "Evals"], ["/admin/settings", "Model & prompts"], ["/admin/users", "Users & limits"], ["/admin/audit", "Audit log"]]

export function AdminNav() {
  const path = usePathname()
  const { data: usage } = useSWR("usage", () => agent.usage())
  const readOnly = usage && !usage.is_admin
  return (
    <div className="border-b">
      <div className="flex items-center justify-between gap-3 px-6 pt-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><ShieldIcon className="size-5 text-brand" />Admin</h1>
          <p className="text-sm text-muted-foreground">Performance, quality and governance for the TalentScope agent.</p>
        </div>
        <div className="flex items-center gap-2">
          {readOnly && <span className="flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-xs"><EyeIcon className="size-3.5" />Reviewer view · read-only, other users masked</span>}
          <span className="hidden lg:block"><ThemeToggle /></span>
        </div>
      </div>
      <nav className="mt-3 flex gap-1 overflow-x-auto px-4">
        {LINKS.map(([href, label]) => {
          const active = href === "/admin" ? path === "/admin" : path.startsWith(href)
          return <Link key={href} href={href} className={cn("border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors", active ? "border-brand font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{label}</Link>
        })}
      </nav>
    </div>
  )
}
