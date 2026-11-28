"use client"

import * as React from "react"

import { AgentConsole } from "@/components/agent/agent-console"

export type ConsoleMode = "docked" | "floating" | "hidden"
interface Rect { x: number; y: number; w: number; h: number }
interface Layout { mode: ConsoleMode; width: number; rect: Rect }

const KEY = "ts:console-layout"
const MIN_W = 320
const MAX_W = 760
const DEFAULT: Layout = { mode: "docked", width: 420, rect: { x: 0, y: 80, w: 440, h: 560 } }

function load(): Layout {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Layout> | null
    return saved ? { ...DEFAULT, ...saved, rect: { ...DEFAULT.rect, ...saved.rect } } : DEFAULT
  } catch {
    return DEFAULT
  }
}

let cache: Layout | null = null
const listeners = new Set<() => void>()
const snapshot = () => (cache ??= load())
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
function save(patch: Partial<Layout>) {
  cache = { ...snapshot(), ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* storage unavailable */ }
  listeners.forEach((fn) => fn())
}

/** Console layout shared across the app and remembered between visits. */
export function useConsoleLayout() {
  const layout = React.useSyncExternalStore(subscribe, snapshot, () => DEFAULT)
  return { layout, update: save }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Drag with the pointer; `onMove` gets the distance from where the drag started. */
function useDrag(onMove: (dx: number, dy: number) => void, onEnd?: () => void) {
  return (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return
    e.preventDefault()
    const sx = e.clientX
    const sy = e.clientY
    const move = (ev: PointerEvent) => onMove(ev.clientX - sx, ev.clientY - sy)
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      document.body.style.userSelect = ""
      onEnd?.()
    }
    document.body.style.userSelect = "none"
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }
}

export function ConsoleDock({ layout, update }: ReturnType<typeof useConsoleLayout>) {
  const { mode, width, rect } = layout
  const start = React.useRef({ width, rect })

  const resizeDocked = useDrag((dx) => update({ width: clamp(start.current.width - dx, MIN_W, MAX_W) }))
  const moveFloating = useDrag((dx, dy) => update({
    rect: { ...start.current.rect, x: clamp(start.current.rect.x + dx, 0, window.innerWidth - 120), y: clamp(start.current.rect.y + dy, 0, window.innerHeight - 48) },
  }))
  const resizeFloating = useDrag((dx, dy) => update({
    rect: { ...start.current.rect, w: clamp(start.current.rect.w + dx, MIN_W, window.innerWidth - 16), h: clamp(start.current.rect.h + dy, 280, window.innerHeight - 16) },
  }))
  const remember = () => { start.current = { width, rect } }

  if (mode === "hidden") return null

  if (mode === "floating") {
    const x = rect.x || (typeof window === "undefined" ? 0 : window.innerWidth - rect.w - 24)
    return (
      <div data-tour="console" role="region" aria-label="Agent console (floating)"
           className="fixed z-40 hidden overflow-hidden rounded-xl border border-console-border shadow-2xl lg:block"
           style={{ left: x, top: rect.y, width: rect.w, height: rect.h }}>
        <AgentConsole
          onClose={() => update({ mode: "hidden" })}
          onDock={() => update({ mode: "docked" })}
          onHeaderPointerDown={(e) => { start.current = { width, rect: { ...rect, x } }; moveFloating(e) }}
        />
        <div aria-hidden onPointerDown={(e) => { remember(); resizeFloating(e) }}
             className="absolute right-0 bottom-0 size-4 cursor-nwse-resize"
             style={{ background: "linear-gradient(135deg, transparent 50%, rgb(255 255 255 / 0.25) 50%)" }} />
      </div>
    )
  }

  return (
    <aside data-tour="console" className="relative hidden shrink-0 border-l border-console-border lg:block" style={{ width }}>
      <div role="separator" aria-orientation="vertical" aria-label="Resize the console" tabIndex={0}
           onPointerDown={(e) => { remember(); resizeDocked(e) }}
           onKeyDown={(e) => {
             if (e.key === "ArrowLeft") update({ width: clamp(width + 24, MIN_W, MAX_W) })
             if (e.key === "ArrowRight") update({ width: clamp(width - 24, MIN_W, MAX_W) })
           }}
           className="absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize transition-colors hover:bg-brand/40 focus-visible:bg-brand/40 focus-visible:outline-none" />
      <AgentConsole onClose={() => update({ mode: "hidden" })} onPopOut={() => update({ mode: "floating", rect: { ...rect, x: 0 } })} />
    </aside>
  )
}
