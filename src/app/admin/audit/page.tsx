"use client"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAudit } from "@/lib/admin"
import { ago } from "@/lib/format"

export default function AuditPage() {
  const { data } = useAudit()
  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-muted-foreground">Every consequential action — approvals, agent stage moves, setting changes, evals, deletions — with who did it and when.</p>
      <div className="overflow-hidden rounded-xl border bg-card">
        {!data ? <Skeleton className="m-4 h-64" /> : (
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent"><TableHead>When</TableHead><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead>Target</TableHead><TableHead>Details</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.entries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground" title={new Date(e.created_at).toLocaleString()}>{ago(e.created_at)}</TableCell>
                  <TableCell className="font-mono text-xs">{e.mine ? <Badge variant="secondary">you</Badge> : e.owner}</TableCell>
                  <TableCell><Badge variant="outline" className="font-mono text-[11px]">{e.action}</Badge></TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{e.target_type}{e.target_id ? ` · ${e.target_id.slice(0, 8)}` : ""}</TableCell>
                  <TableCell className="max-w-md truncate font-mono text-[11px] text-muted-foreground">{Object.keys(e.details ?? {}).length ? JSON.stringify(e.details) : "—"}</TableCell>
                </TableRow>
              ))}
              {data.entries.length === 0 && <TableRow><TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">No audit entries yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
