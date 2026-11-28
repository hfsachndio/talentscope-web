import {
  ArrowRightIcon, BadgeCheckIcon, BotIcon, EyeOffIcon, FileSearchIcon, FilterIcon, GaugeIcon, GitBranchIcon,
  HandIcon, ListChecksIcon, MailCheckIcon, ScaleIcon, ShieldCheckIcon, SparklesIcon, UsersIcon,
} from "lucide-react"
import Link from "next/link"

import { GuestStart } from "@/components/app/guest-start"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/brand/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const GITHUB_WEB = "https://github.com/hfsachndio/talentscope-web"
const GITHUB_AGENT = "https://github.com/hfsachndio/talentscope-agent"

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b bg-background/75 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><a href="#how">How it works</a></Button>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><a href="#harness">Harness</a></Button>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><a href={GITHUB_AGENT} target="_blank" rel="noreferrer">GitHub</a></Button>
            <ThemeToggle />
            <Button asChild size="sm" variant="outline"><Link href="/login">Sign in</Link></Button>
          </nav>
        </div>
      </header>

      {/* ── hero ─────────────────────────────────────────────────────────── */}
      <section className="relative">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
          <div>
            <Badge variant="outline" className="mb-5 gap-1.5 border-brand/30 bg-brand-soft/60 text-brand">
              <BotIcon className="size-3.5" /> LangGraph Deep Agent · for any role you hire
            </Badge>
            <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
              From a stack of CVs to a shortlist you can <span className="text-brand">defend.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Paste any job description — nurse, accountant, engineer, account manager. TalentScope builds the rubric, screens
              every CV <strong className="text-foreground">blind</strong> to names and demographics, quotes the CV for every
              score, flags padded claims, and drafts outreach that waits for your approval.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <GuestStart sample />
              <GuestStart variant="outline">Start with your own role</GuestStart>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              No signup needed — private guest workspace. Samples span customer success, ICU nursing and accounting; all CVs are fictional.
            </p>
          </div>
          <HeroConsole />
        </div>
      </section>

      {/* ── proof strip ──────────────────────────────────────────────────── */}
      <section className="border-y bg-muted/30">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-8 md:grid-cols-4">
          {[
            { icon: EyeOffIcon, t: "Blind first pass", d: "Scorer never sees name, photo, age or gender" },
            { icon: BadgeCheckIcon, t: "Verified evidence", d: "Every quote is checked against the CV — fabrications are dropped" },
            { icon: FilterIcon, t: "Rules before AI", d: "Knockouts are deterministic code, applied equally" },
            { icon: HandIcon, t: "Human approval", d: "Emails pause the agent until you approve or edit" },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon className="size-4.5" /></div>
              <div><div className="text-sm font-medium">{t}</div><div className="text-xs text-muted-foreground">{d}</div></div>
            </div>
          ))}
        </div>
      </section>

      {/* ── workflow ─────────────────────────────────────────────────────── */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
        <SectionTitle eyebrow="The workflow" title="One job, done properly" sub="A recruiter's real screening loop — not a chat box with a prompt." />
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {[
            { icon: ListChecksIcon, t: "Rubric from any JD", d: "The rubric-builder sub-agent turns any job description — clinical, finance, sales, tech — into weighted must-haves, nice-to-haves and red flags. You can edit every line." },
            { icon: FileSearchIcon, t: "Upload CVs", d: "PDF or DOCX. Parsed, facts extracted, identity redacted, indexed for semantic + keyword search." },
            { icon: ScaleIcon, t: "Screen with receipts", d: "Knockouts → blind scoring → evidence check → red flags → ranked shortlist, all streamed live." },
            { icon: MailCheckIcon, t: "Act", d: "Compare candidates, ask the pool questions, generate interview kits and approve outreach." },
          ].map(({ icon: Icon, t, d }, i) => (
            <li key={t} className="group relative rounded-xl border bg-card p-5 transition-colors hover:border-brand/40">
              <div className="mb-4 flex items-center justify-between">
                <div className="grid size-9 place-items-center rounded-lg bg-muted text-foreground group-hover:bg-brand-soft group-hover:text-brand"><Icon className="size-4.5" /></div>
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
              </div>
              <div className="font-medium">{t}</div>
              <p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── harness ──────────────────────────────────────────────────────── */}
      <section id="harness" className="border-t bg-muted/20">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <SectionTitle eyebrow="Under the hood" title="A real agent harness" sub="Planning, sub-agents, domain skills, long-term memory, deterministic tools and a human in the loop — persisted in Supabase so a run can pause on one request and resume on another." />
          <HarnessDiagram />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: ShieldCheckIcon, t: "Guardrails in code", d: "Weighted arithmetic, knockout rules, quote verification and timeline checks are plain Python — auditable and unit-tested." },
              { icon: GaugeIcon, t: "Observable", d: "Every run records its trace, tokens, latency, cost and model fallbacks. Admins get health charts and a run explorer." },
              { icon: GitBranchIcon, t: "Evaluated", d: "A labelled eval suite measures band accuracy, knockout accuracy, ranking and evidence precision on demand." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-xl border bg-card p-5">
                <Icon className="mb-3 size-5 text-brand" />
                <div className="font-medium">{t}</div>
                <p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="relative overflow-hidden rounded-2xl border bg-console px-8 py-12 text-console-foreground">
          <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-brand/30 blur-3xl" />
          <div className="relative max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight">See it screen a role in under a minute.</h2>
            <p className="mt-3 text-console-muted">Pick a sample — Customer Success Manager, ICU Registered Nurse or Senior Accountant — each with five fictional CVs and deliberate edge cases: keyword-stuffers, overlapping dates, missing certifications. Or paste your own job description.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <GuestStart sample />
              <Button asChild size="lg" variant="outline" className="border-console-border bg-transparent text-console-foreground hover:bg-white/5 hover:text-console-foreground">
                <a href={GITHUB_AGENT} target="_blank" rel="noreferrer">Read the code <ArrowRightIcon className="size-4" /></a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><Logo /><span className="hidden sm:inline">· built by Hafsah Zulfiqar</span></div>
          <div className="flex gap-4">
            <a className="hover:text-foreground" href={GITHUB_WEB} target="_blank" rel="noreferrer">Frontend repo</a>
            <a className="hover:text-foreground" href={GITHUB_AGENT} target="_blank" rel="noreferrer">Agent repo</a>
            <a className="hover:text-foreground" href="https://talentscope-agent.vercel.app/docs" target="_blank" rel="noreferrer">API docs</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

function SectionTitle({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  return (
    <div className="max-w-2xl">
      <div className="text-xs font-semibold tracking-widest text-brand uppercase">{eyebrow}</div>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-3 text-muted-foreground">{sub}</p>
    </div>
  )
}

function HeroConsole() {
  const lines: { t: string; who: string; text: string; tone?: string }[] = [
    { t: "0.0s", who: "plan", text: "☑ knockouts  ☑ blind scoring  ◐ shortlist  ○ summary", tone: "text-console-foreground" },
    { t: "0.4s", who: "tool", text: "apply_knockouts → 3 passed · 2 failed (ACLS missing, min_years)" },
    { t: "1.1s", who: "tool", text: "score_candidates ×3  — redacted CVs only" },
    { t: "6.8s", who: "  ↳", text: "C-7F2A scored 91 · strong yes" },
    { t: "7.2s", who: "  ↳", text: "C-19BE scored 38 · no · 2 unverifiable quotes rejected", tone: "text-amber-300" },
    { t: "7.9s", who: "flag", text: "overlapping full-time roles for 18 months", tone: "text-rose-300" },
    { t: "8.6s", who: "tool", text: "move_candidate → Grace Okonkwo · shortlisted" },
    { t: "9.3s", who: "task", text: "outreach-writer · draft_email ⏸ awaiting your approval", tone: "text-teal-300" },
  ]
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-6 rounded-3xl bg-brand/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-console-border bg-console font-mono text-[12.5px] text-console-muted shadow-2xl">
        <div className="flex items-center gap-2 border-b border-console-border px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-rose-400/80" /><span className="size-2.5 rounded-full bg-amber-300/80" /><span className="size-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 text-console-foreground">agent console</span>
          <span className="ml-auto flex items-center gap-1.5 text-teal-300"><span className="size-1.5 animate-pulse-dot rounded-full bg-teal-300" />live</span>
        </div>
        <div className="space-y-1.5 p-4">
          {lines.map((l, i) => (
            <div key={i} className="flex gap-3 animate-in fade-in slide-in-from-bottom-1 fill-mode-both" style={{ animationDelay: `${i * 220}ms`, animationDuration: "500ms" }}>
              <span className="w-9 shrink-0 text-right text-console-muted/60">{l.t}</span>
              <span className="w-9 shrink-0 text-teal-300/90">{l.who}</span>
              <span className={l.tone ?? ""}>{l.text}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-console-border px-4 py-2 text-[11px]">
          <span>gemini-flash-lite · 7 LLM calls · 14.2k tokens</span>
          <span className="flex items-center gap-1"><UsersIcon className="size-3" /> ICU nurse · 5 CVs</span>
        </div>
      </div>
    </div>
  )
}

function HarnessDiagram() {
  const subs = [
    { n: "rubric-builder", d: "JD → weighted rubric", tools: "get_job_context · save_rubric" },
    { n: "outreach-writer", d: "Invites & rejections", tools: "draft_email ⏸ approval" },
    { n: "interview-kit-writer", d: "Questions that probe gaps", tools: "save_interview_kit" },
    { n: "pool-researcher", d: "Questions across all CVs", tools: "search_candidate_pool (hybrid)" },
  ]
  return (
    <div className="mt-10 rounded-2xl border bg-card p-6">
      <div className="mx-auto max-w-3xl rounded-xl border-2 border-brand/40 bg-brand-soft/40 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <SparklesIcon className="size-4 text-brand" />
          <span className="font-semibold">Orchestrator</span>
          <span className="text-sm text-muted-foreground">gemini-flash-lite · fallback flash · circuit breaker · call limits</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["write_todos", "virtual files", "skills/", "memory", "get_job_context", "apply_knockouts", "score_candidates", "move_candidate", "compare_candidates", "remember_preference"].map((t) => (
            <span key={t} className="rounded-md border bg-background px-2 py-0.5 font-mono text-[11.5px]">{t}</span>
          ))}
        </div>
      </div>
      <div className="mx-auto h-6 w-px bg-border" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {subs.map((s) => (
          <div key={s.n} className="rounded-xl border bg-background p-4">
            <div className="font-mono text-[13px] font-semibold">{s.n}</div>
            <div className="mt-1 text-sm text-muted-foreground">{s.d}</div>
            <div className="mt-3 font-mono text-[11px] text-brand">{s.tools}</div>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-3 text-center text-xs text-muted-foreground sm:grid-cols-3">
        <div className="rounded-lg border border-dashed p-3"><b className="text-foreground">Skills</b> · scoring-guide, competency-frameworks, fair-hiring, outreach-style</div>
        <div className="rounded-lg border border-dashed p-3"><b className="text-foreground">Supabase</b> · Postgres + RLS, pgvector, Storage, LangGraph checkpoints</div>
        <div className="rounded-lg border border-dashed p-3"><b className="text-foreground">Next.js</b> · live SSE trace, approvals, board, compare, admin</div>
      </div>
    </div>
  )
}
