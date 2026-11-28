"use client"

import { RotateCcwIcon } from "lucide-react"
import Link from "next/link"

import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-md">
        <LogoMark className="mx-auto size-10" />
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-muted-foreground">An unexpected error occurred. Your data is safe — try again, or head back to the workspace.</p>
        {error.digest && <p className="mt-2 font-mono text-xs text-muted-foreground">ref {error.digest}</p>}
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={reset}><RotateCcwIcon className="size-4" />Try again</Button>
          <Button asChild variant="outline"><Link href="/app">Workspace</Link></Button>
        </div>
      </div>
    </div>
  )
}
