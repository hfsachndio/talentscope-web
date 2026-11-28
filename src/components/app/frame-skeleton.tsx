export function FrameSkeleton() {
  return (
    <div className="flex h-dvh">
      <div className="hidden w-64 shrink-0 border-r bg-sidebar lg:block" />
      <div className="flex-1 space-y-4 p-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted/60" />
      </div>
    </div>
  )
}
