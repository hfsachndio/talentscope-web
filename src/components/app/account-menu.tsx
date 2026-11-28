"use client"
import { LogOutIcon, SaveIcon, UserIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/app/confirm-dialog"
import { useUser } from "@/lib/data"
import { initials } from "@/lib/format"
import { supabaseBrowser } from "@/lib/supabase/client"

export function AccountMenu() {
  const router = useRouter()
  const { data: user, mutate } = useUser()
  const [saveOpen, setSaveOpen] = React.useState(false)
  const guest = user?.is_anonymous
  const label = user === undefined ? "Loading…" : guest ? "Guest workspace" : user?.email ?? "Account"

  const [confirmOut, setConfirmOut] = React.useState(false)
  async function signOut() {
    await supabaseBrowser().auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-auto w-full justify-start gap-2.5 px-2 py-2">
            <Avatar className="size-7"><AvatarFallback className="bg-brand-soft text-[11px] text-brand">{guest ? <UserIcon className="size-3.5" /> : initials(user?.email ?? "U")}</AvatarFallback></Avatar>
            <div className="min-w-0 text-left">
              <div className="truncate text-sm font-medium">{label}</div>
              <div className="text-[11px] text-muted-foreground">{user === undefined ? "\u00a0" : guest ? "Not saved — click to keep it" : "Signed in"}</div>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel className="truncate">{label}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {guest && <DropdownMenuItem onSelect={() => setSaveOpen(true)}><SaveIcon className="size-4" />Save my workspace</DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => (guest ? setConfirmOut(true) : signOut())}><LogOutIcon className="size-4" />Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SaveWorkspaceDialog open={saveOpen} onOpenChange={setSaveOpen} onSaved={() => mutate()} />
      <ConfirmDialog open={confirmOut} onOpenChange={setConfirmOut} destructive confirmLabel="Sign out"
                     title="Sign out of the guest workspace?"
                     description="Guest workspaces can't be recovered after signing out. Save it as an account first if you want to keep it."
                     onConfirm={signOut} />
    </>
  )
}

function SaveWorkspaceDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  const [busy, setBusy] = React.useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    const { data, error } = await supabaseBrowser().auth.updateUser({ email: String(f.get("email")), password: String(f.get("password")) })
    setBusy(false)
    if (error) return toast.error(error.message)
    if (data.user && !data.user.is_anonymous) {
      toast.success("Workspace saved", { description: "Sign in with this email next time — your roles and candidates are kept." })
    } else {
      toast.success("Almost there", { description: "Confirm the email we just sent — your roles and candidates stay attached to this account." })
    }
    onSaved()
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keep this workspace</DialogTitle>
          <DialogDescription>Turn your guest session into an account. Everything you created stays.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5"><Label htmlFor="se">Email</Label><Input id="se" name="email" type="email" required /></div>
          <div className="space-y-1.5"><Label htmlFor="sp">Password</Label><Input id="sp" name="password" type="password" minLength={8} required /></div>
          <DialogFooter><Button type="submit" disabled={busy}>Save workspace</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
