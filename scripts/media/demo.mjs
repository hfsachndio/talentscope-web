// Records the full narrated demo flow on the live site with a visible, human paced pointer.
// Scenes are timed to the demo script so a voiceover fits; waits for the model are marked so the edit can shorten them.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "https://talentscope-web.vercel.app"
const OUT = path.resolve(process.env.OUT_DIR ?? "media-out")
const CVS = path.resolve("public/samples/senior-accountant")
fs.mkdirSync(path.join(OUT, "frames"), { recursive: true })

const JD = `Harbor & Pike Logistics (fictional) is a regional freight group with entities in Pakistan, the UAE and Saudi Arabia. We're hiring a Senior Accountant to own the monthly close for our group reporting.

You will:
Own the month end close for three entities: journals, accruals, prepayments and reconciliations.
Prepare IFRS financial statements and the group consolidation, including intercompany eliminations.
Be the main contact for external auditors and coordinate year end audit requests.
Improve close speed and controls; supervise two junior accountants.

Requirements:
4+ years of accounting experience, ideally in a multi entity group.
Strong IFRS knowledge (ACCA, ACA or CPA qualified or finalist).
Advanced Excel; experience with an ERP such as NetSuite, SAP or Oracle.

Nice to have:
Experience with consolidation tools and multi currency.
Process improvement or close automation projects.

Notice period of 8 weeks or less.`

// Seconds each scene should last on screen (excluding model waits), from the script's Say lines.
const TARGET = { problem: 32, create: 28, rubric: 26, edit: 12, upload: 30, screen: 24, scorecard: 22, swipe: 18, ask: 30, memory: 14, admin: 30, close: 15 }

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25, colorScheme: "light" })
await context.addInitScript(() => {
  try { localStorage.setItem("ts:tour:workspace-v1", "done") } catch {}
  const svg = '<svg width="24" height="32" viewBox="0 0 24 32"><path d="M3 2 L3 25 L9 19.6 L13.4 29 L17.2 27.3 L12.8 18.1 L20.6 18.1 Z" fill="#111827" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/></svg>'
  function cursor() {
    let c = document.getElementById("__cur")
    if (!c && document.documentElement) {
      c = document.createElement("div"); c.id = "__cur"; c.innerHTML = svg
      Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: "2147483647", pointerEvents: "none",
        filter: "drop-shadow(0 1px 2px rgba(0,0,0,.35))", willChange: "transform" })
      document.documentElement.appendChild(c)
    }
    return c
  }
  const place = (x, y) => { const c = cursor(); if (c) c.style.transform = `translate(${x - 3}px, ${y - 2}px)` }
  window.__place = place
  document.addEventListener("mousemove", (e) => { window.__cx = e.clientX; window.__cy = e.clientY; place(e.clientX, e.clientY) }, true)
  document.addEventListener("mousedown", (e) => {
    const r = document.createElement("div")
    Object.assign(r.style, { position: "fixed", left: `${e.clientX - 14}px`, top: `${e.clientY - 14}px`, width: "28px", height: "28px",
      borderRadius: "50%", background: "rgba(20,184,166,.35)", zIndex: "2147483646", pointerEvents: "none",
      transition: "transform .35s ease-out, opacity .35s ease-out" })
    document.documentElement.appendChild(r)
    requestAnimationFrame(() => { r.style.transform = "scale(1.8)"; r.style.opacity = "0" })
    setTimeout(() => r.remove(), 400)
  }, true)
})
const page = await context.newPage()
page.setDefaultTimeout(60_000)

// Frames with timestamps from the Chrome screencast.
const cdp = await context.newCDPSession(page)
const frames = []
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  const file = `f${String(frames.length).padStart(6, "0")}.jpg`
  fs.writeFileSync(path.join(OUT, "frames", file), Buffer.from(data, "base64"))
  frames.push({ file, t: metadata.timestamp })
  await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
})

const now = () => Date.now() / 1000
const marks = [], waits = []
let sceneStart = 0, sceneWait = 0, sceneName = ""
const sleep = (ms) => page.waitForTimeout(ms)
const rand = (a, b) => a + Math.random() * (b - a)
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// ---------- human pointer ----------
const cur = { x: 760, y: 430 }
async function moveTo(x, y, { speed = 1 } = {}) {
  const fx = cur.x, fy = cur.y, dx = x - fx, dy = y - fy, dist = Math.hypot(dx, dy)
  if (dist < 2) return
  const dur = (Math.min(1150, 280 + dist * 0.6) / speed) * rand(0.85, 1.15)
  const steps = Math.max(14, Math.round(dur / 16))
  const nx = -dy / dist, ny = dx / dist, off = rand(-0.16, 0.16) * Math.min(dist, 600)
  const c1 = { x: fx + dx * 0.28 + nx * off, y: fy + dy * 0.28 + ny * off }
  const c2 = { x: fx + dx * 0.72 + nx * off * 0.45, y: fy + dy * 0.72 + ny * off * 0.45 }
  const over = dist > 280 && Math.random() < 0.55 ? rand(4, 9) : 0
  const ex = x + (dx / dist) * over, ey = y + (dy / dist) * over
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps), u = 1 - t
    const px = u ** 3 * fx + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * ex
    const py = u ** 3 * fy + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * ey
    await page.mouse.move(px + rand(-0.4, 0.4), py + rand(-0.4, 0.4))
    await sleep(dur / steps)
  }
  if (over) { await sleep(rand(40, 90)); await page.mouse.move(x, y, { steps: 5 }) }
  cur.x = x; cur.y = y
}
async function boxOf(loc) {
  await loc.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {})
  const b = await loc.boundingBox({ timeout: 8000 })
  if (!b) throw new Error("no box")
  return b
}
async function point(loc, { pause = [450, 900], spread = 0.22 } = {}) {
  const b = await boxOf(loc)
  await moveTo(b.x + b.width / 2 + rand(-spread, spread) * b.width, b.y + b.height / 2 + rand(-spread, spread) * Math.min(b.height, 40))
  await sleep(rand(...pause))
  return b
}
async function click(loc, opts = {}) {
  await point(loc, { pause: [140, 330], spread: 0.18, ...opts })
  await page.mouse.down(); await sleep(rand(60, 120)); await page.mouse.up()
  await sleep(rand(280, 520))
}
async function type(text, { fast = false } = {}) {
  for (const ch of text) {
    await page.keyboard.type(ch)
    await sleep(fast ? rand(25, 60) : ch === " " ? rand(70, 160) : rand(45, 115))
  }
}
async function scroll(dy, { ms = 1400 } = {}) {
  const steps = Math.max(8, Math.round(ms / 45))
  let done = 0
  for (let i = 1; i <= steps; i++) {
    const target = dy * ease(i / steps)
    await page.mouse.wheel(0, target - done); done = target
    await sleep(ms / steps)
  }
}
async function drift(ms, region) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    const r = region ?? { x: 380, y: 200, width: 900, height: 500 }
    await moveTo(r.x + rand(0.15, 0.85) * r.width, r.y + rand(0.2, 0.8) * r.height, { speed: rand(0.35, 0.6) })
    await sleep(Math.min(end - Date.now(), rand(900, 2200)))
  }
}
async function waitFor(fn) {
  const t0 = now()
  await fn()
  const t1 = now()
  waits.push({ start: t0, end: t1, scene: sceneName }); sceneWait += t1 - t0
}
async function closeSheets() {
  for (let i = 0; i < 3; i++) {
    const d = page.getByRole("dialog")
    if (!(await d.count())) return
    await page.keyboard.press("Escape"); await sleep(700)
    if (await d.count()) {
      const x = d.last().getByRole("button", { name: /close/i }).first()
      if (await x.count()) await click(x).catch(() => {})
      await sleep(500)
    }
  }
}
async function seeIf(loc, pause) {
  const l = loc.first()
  if (!(await l.isVisible().catch(() => false))) {
    await l.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {})
  }
  if (await l.isVisible().catch(() => false)) await point(l, { pause }).catch(() => {})
}
function scene(name) { sceneName = name; sceneStart = now(); sceneWait = 0; marks.push({ name, t: sceneStart }); console.log("scene", name) }
async function fill(region) {
  const active = now() - sceneStart - sceneWait
  const left = TARGET[sceneName] - active
  if (left > 0.5) await drift(left * 1000, region)
}
async function safe(name, fn) {
  try { await fn() } catch (e) {
    console.log("step failed", name, String(e.message).split("\n")[0], "at", page.url())
    await page.screenshot({ path: path.join(OUT, `fail-${name}.jpg`), type: "jpeg", quality: 80 }).catch(() => {})
  }
}

// ---------- recording ----------
await page.goto(BASE, { waitUntil: "networkidle" })
await page.mouse.move(cur.x, cur.y)
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
await sleep(600)

scene("problem")
await safe("problem", async () => {
  await sleep(1500)
  await point(page.getByRole("heading").first(), { pause: [1500, 2200] })
  await moveTo(900, 520, { speed: 0.6 })
  await scroll(1300, { ms: 3200 })
  await sleep(1800)
  const harness = page.getByText("A real agent harness").first()
  if (await harness.count()) await point(harness, { pause: [1800, 2600] })
  await drift(5000, { x: 300, y: 250, width: 950, height: 450 })
  await scroll(-1300, { ms: 2200 })
  await sleep(800)
  await point(page.getByRole("button", { name: /Start with your own role/ }).first(), { pause: [900, 1400] })
})
await fill({ x: 300, y: 200, width: 900, height: 450 })

scene("create")
await safe("create", async () => {
  await click(page.getByRole("button", { name: /Start with your own role/ }).first())
  await page.waitForURL((u) => new URL(u).pathname.startsWith("/app"), { timeout: 90_000 })
  await sleep(1400)
  await click(page.getByRole("link", { name: /Create a role|New role/ }).first())
  await page.waitForURL(/roles\/new/)
  await sleep(900)
  await click(page.locator("#title")); await type("Senior Accountant")
  await click(page.locator("#department")); await type("Finance")
  await click(page.locator("#location")); await type("Karachi (hybrid)")
  await click(page.locator("#description")); await sleep(400)
  await page.keyboard.insertText(JD); await sleep(900)
  await click(page.locator("#ko-years")); await type("4")
  await click(page.locator("#ko-skills")); await type("IFRS"); await sleep(250); await page.keyboard.press("Enter")
  await click(page.locator("#ko-notice")); await type("8")
  await sleep(700)
  await fill({ x: 400, y: 250, width: 700, height: 450 })
  await click(page.getByRole("button", { name: "Create role" }))
  await page.waitForURL((u) => /\/app\/roles\/[0-9a-f-]{36}$/.test(new URL(u).pathname), { timeout: 60_000 })
  await page.getByRole("heading", { name: /Senior Accountant/ }).waitFor()
  await sleep(1200)
})
const roleUrl = page.url()

scene("rubric")
await safe("rubric", async () => {
  await click(page.getByRole("button", { name: "Build rubric" }).first())
  await sleep(2500)
  const sep = page.getByRole("separator", { name: "Resize the console" })
  if (await sep.count()) {
    const b = await point(sep, { pause: [300, 500], spread: 0 })
    await page.mouse.down(); await sleep(150)
    await moveTo(b.x - 150, b.y + b.height / 2 + rand(-10, 10), { speed: 0.5 })
    await sleep(120); await page.mouse.up(); await sleep(1200)
  }
  await click(page.getByRole("button", { name: "Pop out the console" }))
  await sleep(2600)
  await drift(2000, { x: 900, y: 200, width: 400, height: 400 })
  await click(page.getByRole("button", { name: "Dock the console" }))
  await sleep(1500)
  await waitFor(() => page.getByRole("button", { name: /Upload CVs/ }).first().waitFor({ timeout: 150_000 }))
  await sleep(1500)
})
await fill({ x: 1050, y: 150, width: 380, height: 550 })

scene("edit")
await safe("edit", async () => {
  await click(page.getByRole("tab", { name: "Rubric & rules" }))
  await sleep(1500)
  const slider = page.getByRole("slider").first()
  if (await slider.count()) {
    await point(slider, { pause: [300, 500], spread: 0 })
    await page.mouse.down(); await sleep(100)
    const b = await slider.boundingBox()
    await moveTo(b.x + 60, b.y + b.height / 2, { speed: 0.6 })
    await page.mouse.up(); await sleep(700)
  }
  const save = page.getByRole("button", { name: /^Save v\d+/ })
  if (await save.count()) await click(save)
  await sleep(1200)
})
await fill({ x: 300, y: 250, width: 750, height: 450 })

scene("upload")
await safe("upload", async () => {
  await click(page.getByRole("button", { name: /Upload CVs/ }).first())
  await sleep(1100)
  const files = fs.readdirSync(CVS).map((f) => path.join(CVS, f))
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), click(page.getByText("Drop CVs here or click to browse"))])
  await chooser.setFiles(files)
  await sleep(2500)
  await waitFor(() => page.getByText(/CVs? added/).first().waitFor({ timeout: 180_000 }))
  await sleep(1200)
  await drift(2500, { x: 500, y: 300, width: 500, height: 300 })
  await click(page.getByRole("button", { name: "Done" }))
  await sleep(900)
  await click(page.getByRole("tab", { name: "Candidates" }))
  await sleep(1500)
  const maria = page.locator("tbody tr").filter({ hasText: "Maria" }).first()
  if (await maria.count()) await point(maria, { pause: [2500, 3200], spread: 0.1 })
})
await fill({ x: 350, y: 300, width: 700, height: 300 })

scene("screen")
await safe("screen", async () => {
  await click(page.getByRole("button", { name: /^Screen \d+ candidate/ }).first())
  await sleep(3500)
  await drift(2500, { x: 1050, y: 200, width: 380, height: 500 })
  await waitFor(() => page.getByRole("button", { name: /^Review \d+ card/ }).first().waitFor({ timeout: 180_000 }))
  await sleep(1500)
  await click(page.getByRole("tab", { name: "Candidates" })).catch(() => {})
  await sleep(1200)
  await drift(3000, { x: 350, y: 280, width: 700, height: 260 })
})
await fill({ x: 350, y: 280, width: 700, height: 260 })

scene("scorecard")
await safe("scorecard", async () => {
  await click(page.locator("tbody tr").filter({ hasText: "Wei" }).first())
  await page.getByText("Fairness receipt").waitFor()
  await sleep(1800)
  const sheet = page.getByRole("dialog").last()
  const b = await sheet.boundingBox()
  await moveTo(b.x + b.width * 0.5, b.y + b.height * 0.55, { speed: 0.6 })
  await scroll(700, { ms: 2600 }); await sleep(1800)
  await scroll(900, { ms: 2600 }); await sleep(1500)
  await seeIf(sheet.getByText("Fairness receipt"), [1600, 2200])
  await closeSheets(); await sleep(400)
  await click(page.locator("tbody tr").filter({ hasText: "James" }).first())
  await sleep(1500)
  const js = page.getByRole("dialog").last()
  const jb = await js.boundingBox().catch(() => null)
  if (jb) { await moveTo(jb.x + jb.width * 0.5, jb.y + jb.height * 0.5, { speed: 0.6 }); await scroll(500, { ms: 2000 }); await sleep(1200) }
  await seeIf(js.getByText(/red flag/i), [1500, 2000])
})
await closeSheets()
await fill({ x: 350, y: 280, width: 700, height: 260 })

scene("swipe")
await safe("swipe", async () => {
  await closeSheets()
  await click(page.getByRole("tab", { name: /Shortlist/ }))
  const card = page.getByTestId("swipe-card")
  await card.waitFor(); await sleep(1300)
  await point(card, { pause: [1500, 2000], spread: 0.3 })
  await page.keyboard.press("ArrowRight"); await sleep(1500)
  await page.keyboard.press("ArrowLeft"); await sleep(1500)
  await page.keyboard.press("z"); await sleep(1300)
  const b = await point(card, { pause: [300, 500], spread: 0.1 })
  await page.mouse.down(); await sleep(120)
  await moveTo(b.x + b.width / 2 + 330, b.y + b.height / 2 + rand(-15, 15), { speed: 0.55 })
  await page.mouse.up(); await sleep(1600)
})
await fill({ x: 400, y: 250, width: 600, height: 400 })

scene("ask")
await safe("ask", async () => {
  await closeSheets()
  await click(page.getByRole("tab", { name: "Ask the agent" }))
  await sleep(900)
  const box = page.getByPlaceholder(/Ask about/).first()
  await click(box); await type("Who has the strongest group consolidation experience?")
  await sleep(500); await page.keyboard.press("Enter")
  await sleep(2500)
  await waitFor(() => page.getByText("Working, watch the console").waitFor({ state: "detached", timeout: 150_000 }))
  await sleep(1800)
  await drift(3500, { x: 380, y: 250, width: 600, height: 350 })
  await click(box); await type("Draft an invite for Wei Zhang.")
  await sleep(400); await page.keyboard.press("Enter")
  await sleep(2000)
  await waitFor(() => page.getByRole("button", { name: /^Approve/ }).first().waitFor({ timeout: 150_000 }))
  await sleep(1500)
  await click(page.getByRole("button", { name: "Edit", exact: true }).first())
  await sleep(800)
  const ph = await box.elementHandle()
  const tas = page.locator("textarea")
  let body = tas.first()
  for (let i = 0; i < await tas.count(); i++) {
    const t = tas.nth(i)
    if (ph && await t.evaluate((el, b) => el !== b, ph) && await t.isVisible()) { body = t; break }
  }
  await click(body); await page.keyboard.press("End"); await page.keyboard.press("Control+End")
  await type(" Looking forward to speaking with you.", { fast: true })
  await sleep(700)
  await click(page.getByRole("button", { name: /^Approve/ }).first())
  await waitFor(() => page.getByText("Working, watch the console").waitFor({ state: "detached", timeout: 150_000 }).catch(() => {}))
  await sleep(1500)
  await click(page.getByRole("tab", { name: "Candidates" }))
  await sleep(800)
  await click(page.locator("tbody tr").filter({ hasText: "Wei" }).first())
  await sleep(1300)
  await seeIf(page.getByRole("dialog").last().getByText("Approved emails"), [1800, 2400])
})
await closeSheets()
await fill({ x: 380, y: 250, width: 600, height: 350 })

scene("memory")
await safe("memory", async () => {
  await closeSheets()
  await click(page.getByRole("link", { name: "Hiring memory" }))
  await page.waitForURL(/\/app\/memory/); await sleep(1200)
  await click(page.getByPlaceholder(/We value candidates/))
  await type("Prefer candidates with multi entity group consolidation experience", { fast: true })
  await sleep(400)
  await click(page.getByRole("button", { name: "Add", exact: true }))
  await sleep(1300)
  await page.goto(`${roleUrl}/report`); await page.mouse.move(cur.x, cur.y)
  await sleep(1800)
  await drift(2500, { x: 300, y: 200, width: 900, height: 400 })
  const pdf = page.getByRole("button", { name: /Save as PDF/ })
  if (await pdf.count()) await point(pdf, { pause: [1200, 1600] })
})
await fill({ x: 300, y: 200, width: 900, height: 400 })

scene("admin")
await safe("admin", async () => {
  await page.goto(`${BASE}/admin`); await page.mouse.move(cur.x, cur.y)
  await page.getByText("Agent runs", { exact: true }).waitFor(); await sleep(2500)
  await drift(2500, { x: 300, y: 180, width: 950, height: 300 })
  await moveTo(800, 520, { speed: 0.6 }); await scroll(650, { ms: 2200 }); await sleep(1500); await scroll(-650, { ms: 1200 })
  await click(page.getByRole("link", { name: "Run explorer" }))
  await page.locator('tbody a[href^="/admin/runs/"]').first().waitFor(); await sleep(1300)
  await click(page.locator('tbody a[href^="/admin/runs/"]').first())
  await page.waitForURL(/\/admin\/runs\/.+/); await sleep(2200)
  await drift(2500, { x: 300, y: 250, width: 950, height: 400 })
  await click(page.getByRole("link", { name: "Evals" }))
  await page.getByText("Screening quality suite").waitFor(); await sleep(1500)
  const acc = page.getByText("93%").first()
  if (await acc.count()) await point(acc, { pause: [1500, 2000] })
  await click(page.getByRole("link", { name: /Model & limits/ })); await sleep(2200)
  await click(page.getByRole("link", { name: "Audit log" })); await sleep(2200)
})
await fill({ x: 300, y: 250, width: 950, height: 400 })

scene("close")
await safe("close", async () => {
  await page.goto(BASE); await page.mouse.move(cur.x, cur.y)
  await sleep(1500)
})
await fill({ x: 300, y: 200, width: 900, height: 450 })
marks.push({ name: "end", t: now() })

await cdp.send("Page.stopScreencast")
await sleep(400)
fs.writeFileSync(path.join(OUT, "timeline.json"), JSON.stringify({ frames, marks, waits, target: TARGET }, null, 1))
const lines = []
for (let i = 0; i < frames.length; i++) {
  const next = frames[i + 1]?.t ?? frames[i].t + 0.5
  lines.push(`file 'frames/${frames[i].file}'`, `duration ${Math.max(0.001, next - frames[i].t).toFixed(4)}`)
}
lines.push(`file 'frames/${frames.at(-1).file}'`)
fs.writeFileSync(path.join(OUT, "frames.txt"), lines.join("\n"))
await browser.close()
console.log("frames", frames.length, "marks", marks.length, "waits", waits.length)
