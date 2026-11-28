import Link from "next/link"

import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-brand" />
      <circle cx="14.5" cy="14.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.6" className="text-brand-foreground" />
      <path d="M19.5 19.5 24.5 24.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="text-brand-foreground" />
      <path d="M11.6 14.8l2 2 3.6-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-foreground" />
    </svg>
  )
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      <span className="text-[15px]">TalentScope</span>
    </Link>
  )
}
