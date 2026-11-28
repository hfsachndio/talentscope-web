# TalentScope: Web

**The recruiter facing app for TalentScope:** a Next.js workspace where you watch a LangGraph Deep
Agent turn **any job description** into a rubric, blind screen CVs with verified evidence, and draft
outreach that waits for your approval.

[![CI](https://github.com/hfsachndio/talentscope-web/actions/workflows/ci.yml/badge.svg)](https://github.com/hfsachndio/talentscope-web/actions/workflows/ci.yml)
[![E2E](https://github.com/hfsachndio/talentscope-web/actions/workflows/e2e.yml/badge.svg)](https://github.com/hfsachndio/talentscope-web/actions/workflows/e2e.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black) ![Tailwind 4](https://img.shields.io/badge/Tailwind-4-38bdf8) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-new--york-111)

| | |
|---|---|
| **Live** | https://talentscope-web.vercel.app, **Try it with sample CVs** → **Full demo workspace** (instant guest workspace, no signup) |
| **Agent server** | https://github.com/hfsachndio/talentscope-agent, harness design, API, evals |
| **Written note** | [NOTE.md](https://github.com/hfsachndio/talentscope-agent/blob/main/NOTE.md) |

![TalentScope](docs/media/TalentScope-overview.jpg)

**Demo video (1 min 50 s):** [docs/media/TalentScope-demo.mp4](docs/media/TalentScope-demo.mp4), recorded on the live site with real Gemini runs.

## Two minute tour (for reviewers)

1. Open the live URL → **Try it with sample CVs** → **Full demo workspace**. You get four ready roles, one at every step: a new role with only a job description, ready for a rubric and your own CVs (Primary School Teacher), a role with a rubric and five CVs waiting to be screened (Senior Accountant), a fully screened role with scorecards ready to swipe (Customer Success Manager, opened first), and a finished role with a shortlist, rejections and an approved invite (ICU Nurse). A few recruiter preferences are saved in Memory so the agent has something to follow. Or pick a single sample role: **Customer Success Manager**,
   **Registered Nurse, ICU** or **Senior Accountant**. Each has five fictional CVs with deliberate
   edge cases (keyword stuffers, overlapping dates, missing certifications, long notice periods).
   Or **Start with your own role** and paste any job description.
2. **Build rubric** → watch the orchestrator delegate to the `rubric-builder` subagent in the
   console on the right; the rubric uses the role's own vocabulary.
3. **Screen candidates** → knockouts, then blind parallel scoring with live progress
   ("2 unverifiable quotes rejected"), then the shortlist and summary.
4. Click a candidate → scorecard with **verbatim CV evidence**, red flags, timeline, and the
   **fairness receipt** (toggle the blind CV the AI actually scored).
5. **Draft invite** → the agent pauses; **approve or edit** the email in the console; the run resumes.
6. Open **Shortlist** and swipe through the candidate cards (→ shortlist, ← reject, Z undo), try **Ask the agent**, and open the **Shortlist report** (PDF/CSV).
7. **Admin** (read only for reviewers): health charts, run explorer with full traces, and
   **Run eval suite**.

## Screenshots

| Every score quotes the CV, scored blind | Swipe to shortlist: one compact card per candidate |
| --- | --- |
| ![Scorecard](docs/screenshots/05-scorecard.jpg) | ![Swipe deck](docs/screenshots/07-swipe-card.jpg) |
| **Deep Agent live: plan, subagent and tool calls** | **Ask the agent: pool researcher with citations** |
| ![Live console](docs/screenshots/10-console-live.jpg) | ![Ask the agent](docs/screenshots/13-ask-agent.jpg) |
| **Ranked candidates with code checked knockouts** | **Rubric with weights, must haves and hard rules** |
| ![Candidates](docs/screenshots/04-candidates.jpg) | ![Rubric](docs/screenshots/12-rubric-built.jpg) |
| **Outreach saved only after human approval** | **Agent console pops out and docks back** |
| ![Approved email](docs/screenshots/14-approved-email.jpg) | ![Console pop out](docs/screenshots/08-console-popout.jpg) |
| **Admin health: runs, latency, fallbacks** | **Run trace: every step of every run** |
| ![Admin health](docs/screenshots/15-admin-health.jpg) | ![Run trace](docs/screenshots/16-run-trace.jpg) |
| **Eval suite: 93% band accuracy, 100% knockouts** | **Landing page** |
| ![Evals](docs/screenshots/17-evals.jpg) | ![Landing](docs/screenshots/01-landing.jpg) |

## What's in the box

* **Landing**: product story, harness diagram, one click guest start.
* **Auth**: Supabase anonymous sign in for instant guests; email accounts; guests can upgrade
  in place without losing work. Session refresh and route protection in `src/proxy.ts`
  (Next 16's replacement for middleware).
* **Three pane workspace**: roles sidebar · candidates / shortlist (swipe deck) / ask the agent / rubric · live
  **agent console** (dark in both themes) showing plan, nested subagent and tool trace with args and
  results, streamed answer, approval card and per run usage. Drag its edge to resize it, or pop it out into a floating window you can move and resize, then dock it again; the layout is remembered.
* **Swipe deck**: one card per screened candidate: match score, total and relevant experience,
  notice period, non negotiables (knockout checks + must have evidence), strengths, gaps and flags.
  Drag, arrow keys or buttons to shortlist / reject, with undo.
* **First run guide**: a spotlight tour of the workspace on the first visit, reopenable from `?`.
* **Admin**: health dashboard (Recharts), run explorer with trace view, eval suite, model & prompt
  settings, usage limits, audit log.
* **Light & dark** themes, responsive down to mobile (console becomes a sheet).

## How it's built

```
src/
  app/                    routes (App Router, Cache Components / PPR)
    page.tsx              landing
    login/ auth/callback/ auth
    app/                  workspace: overview, roles/[id], roles/[id]/report, roles/new, memory
    admin/                health, runs, runs/[id], evals, settings, audit
  components/
    agent/                agent console, resizable dock and floating window, approval card, markdown renderer
    role/                 candidate table & sheet, swipe deck, ask, rubric editor, uploads, report
    admin/ app/ brand/    shells, nav, stat tiles, logo, theme
    ui/                   shadcn/ui (new-york) primitives
  hooks/use-agent-run.tsx SSE event reducer → console view model, chat, approvals, trace view
  lib/
    agent.ts              typed API client + SSE stream parser (fetch + ReadableStream)
    data.ts               SWR hooks over Supabase (RLS) + mutations
    supabase/             browser/server clients
```

**Data flow.** Reads and simple writes go straight from the browser to Supabase under row level
security (jobs, stage moves, rubric edits, memory). Anything involving the model goes to the agent
server with the user's Supabase JWT and comes back as a stream of typed events, which
`use-agent-run` reduces into the console's view model (plan, nested trace, notes, answer, interrupt,
usage). When tools finish, the workspace revalidates so the board updates while the agent works.

## Develop

```bash
npm install
cp .env.example .env.local   # Supabase URL + publishable key; agent URL
npm run dev
```

## Quality gates

| | |
|---|---|
| `npm run lint` | ESLint (Next + React Compiler rules) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest, SSE reducer, markdown sanitising, formatting |
| `npm run test:e2e` | Playwright against a deployed URL, landing, auth redirect, API health, full guest flow (sample role → tabs → candidate → fairness receipt → admin) |

CI runs lint/typecheck/unit/build on every push; Playwright runs on every successful production
deployment and nightly.

---
Built by **Hafsah Zulfiqar** for the Z360 AI Solutions Engineer take home assignment.
