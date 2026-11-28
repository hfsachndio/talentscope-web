import { Suspense } from "react"

import { RoleWorkspace } from "@/components/role/role-workspace"

export default async function RolePage({ params }: PageProps<"/app/roles/[id]">) {
  const { id } = await params
  return (
    <Suspense>
      <RoleWorkspace jobId={id} />
    </Suspense>
  )
}
