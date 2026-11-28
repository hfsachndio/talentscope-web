import { Suspense } from "react"

import { AdminNav } from "@/components/admin/admin-nav"
import { AppFrame } from "@/components/app/app-frame"
import { FrameSkeleton } from "@/components/app/frame-skeleton"

export const metadata = { title: "Admin" }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FrameSkeleton />}>
      <AppFrame>
        <div className="flex h-full flex-col">
          <AdminNav />
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">{children}</div>
        </div>
      </AppFrame>
    </Suspense>
  )
}
