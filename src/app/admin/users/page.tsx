"use client"
import { BrushCleaningIcon, Settings2Icon } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/agent"
import { useAdminUsers } from "@/lib/admin"
import { ago } from "@/lib/format"

export default function UsersPage() {
  const { data, mutate } = useAdminUsers()
  async function cleanup() {
    if (!confirm("Permanently delete guest workspaces inactive for 7+ days, with all their roles, candidates and runs?")) return
    try {
      const r = await api<{ deleted: number }>("/v1/admin/guests/cleanup", { method: "POST", body: JSON.stringify({ older_than_days: 7 }) })
      toast.success(`Removed ${r.deleted} stale guest workspace(s)`)
      mutate()
    } catch (e) { toast.error(e instanceof Error ? e.message : "Cleanup failed") }
  }
  async function role(id: string, r: "admin" | "recruiter") {
    try { await api(`/v1/admin/users/${id}/role`, { method: "PUT", body: JSON.stringify({ role: r }) }); toast.success("Role updated"); mutate() }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed") }
  }
  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Accounts and guest workspaces with their usage. Daily run limits are set in <Link href="/admin/settings" className="text-brand hover:underline">Model &amp; prompts</Link>.</p>
        {data && !data.read_only && <Button variant="outline" size="sm" onClick={cleanup}><BrushCleaningIcon className="size-4" />Clean up stale guests</Button>}
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        {!data ? <Skeleton className="m-4 h-64" /> : (
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent">
              <TableHead>User</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Roles</TableHead><TableHead className="text-right">Candidates</TableHead>
              <TableHead className="text-right">Runs (24h)</TableHead><TableHead>Joined</TableHead><TableHead>Last seen</TableHead>{!data.read_only && <TableHead />}
            </TableRow></TableHeader>
            <TableBody>
              {data.users.map((u, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono text-xs">{u.owner}{u.mine && <Badge variant="secondary" className="ml-2">you</Badge>}</TableCell>
                  <TableCell>{u.is_guest ? <Badge variant="outline">guest</Badge> : u.role === "admin" ? <Badge className="bg-brand text-brand-foreground">admin</Badge> : <Badge variant="outline">recruiter</Badge>}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{u.jobs}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{u.candidates}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{u.runs} <span className="text-muted-foreground">({u.runs_24h})</span></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{ago(u.created_at)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{ago(u.last_sign_in_at)}</TableCell>
                  {!data.read_only && <TableCell className="text-right">{!u.is_guest && u.owner_id && !u.mine && (
                    <Button size="sm" variant="ghost" onClick={() => role(u.owner_id!, u.role === "admin" ? "recruiter" : "admin")}><Settings2Icon className="size-3.5" />{u.role === "admin" ? "Revoke admin" : "Make admin"}</Button>)}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
