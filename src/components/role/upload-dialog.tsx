"use client"
import { CheckCircle2Icon, FileTextIcon, Loader2Icon, UploadCloudIcon, XCircleIcon } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { agent, ApiError } from "@/lib/agent"
import { refreshJob } from "@/lib/data"
import { SAMPLE_ROLES } from "@/lib/samples"
import { cn } from "@/lib/utils"

type Item = { file: File; status: "queued" | "uploading" | "done" | "error"; message?: string }
const ACCEPT = ".pdf,.docx,.txt"

export function UploadDialog({ jobId, sampleKey, open, onOpenChange }: { jobId: string; sampleKey: string | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [items, setItems] = React.useState<Item[]>([])
  const [drag, setDrag] = React.useState(false)
  const input = React.useRef<HTMLInputElement>(null)
  const running = items.some((i) => i.status === "uploading" || i.status === "queued")

  async function process(files: File[]) {
    const fresh = files.filter((f) => f.size > 0).map((file) => ({ file, status: "queued" as const }))
    if (!fresh.length) return
    setItems((cur) => [...cur, ...fresh])
    let ok = 0
    // two at a time: fast, but gentle on the free-tier model quota
    const queue = [...fresh]
    const worker = async () => {
      for (let it = queue.shift(); it; it = queue.shift()) {
        const f = it.file
        setItems((cur) => cur.map((x) => x.file === f ? { ...x, status: "uploading" } : x))
        try {
          if (f.size > 4 * 1024 * 1024) throw new ApiError(413, "Larger than 4 MB")
          const res = await agent.uploadCv(jobId, f)
          ok++
          setItems((cur) => cur.map((x) => x.file === f ? { ...x, status: "done", message: `${res.candidate.display_name} · ${res.candidate.redactions} identity fields redacted` } : x))
        } catch (e) {
          setItems((cur) => cur.map((x) => x.file === f ? { ...x, status: "error", message: e instanceof Error ? e.message : "Failed" } : x))
        }
      }
    }
    await Promise.all([worker(), worker()])
    refreshJob(jobId)
    if (ok) toast.success(`${ok} CV${ok === 1 ? "" : "s"} added`, { description: "Parsed, redacted and indexed. Ready to screen." })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!running) { onOpenChange(o); if (!o) setItems([]) } }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload CVs</DialogTitle>
          <DialogDescription>PDF, DOCX or TXT up to 4 MB. Each CV is stored privately, parsed, redacted for blind scoring and indexed for search.</DialogDescription>
        </DialogHeader>
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); process(Array.from(e.dataTransfer.files)) }}
          onClick={() => input.current?.click()}
          className={cn("grid cursor-pointer place-items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                        drag ? "border-brand bg-brand-soft/40" : "hover:border-brand/50 hover:bg-muted/40")}>
          <UploadCloudIcon className="mb-2 size-8 text-brand" />
          <div className="font-medium">Drop CVs here or click to browse</div>
          <div className="text-xs text-muted-foreground">Multiple files supported</div>
          <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { process(Array.from(e.target.files ?? [])); e.target.value = "" }} />
        </div>
        {items.length > 0 && (
          <ul className="max-h-60 space-y-1.5 overflow-y-auto">
            {items.map((it, i) => (
              <li key={i} className="flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm">
                {it.status === "done" ? <CheckCircle2Icon className="size-4 text-success" /> : it.status === "error" ? <XCircleIcon className="size-4 text-danger" />
                  : <Loader2Icon className={cn("size-4 text-muted-foreground", it.status === "uploading" && "animate-spin text-brand")} />}
                <div className="min-w-0 flex-1">
                  <div className="truncate">{it.file.name}</div>
                  {it.message && <div className={cn("truncate text-xs", it.status === "error" ? "text-danger" : "text-muted-foreground")}>{it.message}</div>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <div className="mb-1.5 flex items-center gap-1.5 font-medium text-foreground"><FileTextIcon className="size-3.5" />No CVs handy? Download fictional samples to try the upload path:</div>
          <div className="space-y-1.5">
            {[...SAMPLE_ROLES].sort((a, b) => Number(b.key === sampleKey) - Number(a.key === sampleKey)).map((r) => (
              <div key={r.key}>
                <span className="text-foreground/80">{r.title}: </span>
                <span className="inline-flex flex-wrap gap-x-2.5">{r.files.map((f) => <a key={f} href={`/samples/${r.key}/${f}`} download className="text-brand hover:underline">{f.replace(/_CV\.(pdf|docx)$/, "").replaceAll("_", " ")}</a>)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end"><Button variant="outline" disabled={running} onClick={() => { onOpenChange(false); setItems([]) }}>Done</Button></div>
      </DialogContent>
    </Dialog>
  )
}
