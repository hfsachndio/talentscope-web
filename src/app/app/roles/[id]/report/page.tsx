import { ShortlistReport } from "@/components/role/shortlist-report"

export const metadata = { title: "Shortlist report" }

export default async function ReportPage({ params }: PageProps<"/app/roles/[id]/report">) {
  const { id } = await params
  return <ShortlistReport jobId={id} />
}
