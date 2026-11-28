import { Suspense } from "react"

import { AppFrame } from "@/components/app/app-frame"
import { FrameSkeleton } from "@/components/app/frame-skeleton"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FrameSkeleton />}>
      <AppFrame>{children}</AppFrame>
    </Suspense>
  )
}
