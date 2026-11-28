import { RunDetail } from "@/components/admin/run-detail"

export default async function RunPage({ params }: PageProps<"/admin/runs/[id]">) {
  const { id } = await params
  return <RunDetail id={id} />
}
