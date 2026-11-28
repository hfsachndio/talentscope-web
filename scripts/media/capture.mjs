// Records the live site for the portfolio video and README screenshots.
// Frames come from the Chrome screencast with timestamps, so the edit keeps real timing.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "https://talentscope-web.vercel.app"
const OUT = path.resolve(process.env.OUT_DIR ?? "media-out")
fs.mkdirSync(path.join(OUT, "frames"), { recursive: true })
fs.mkdirSync(path.join(OUT, "screenshots"), { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25, colorScheme: "light" })
await context.addInitScript(() => localStorage.setItem("ts:tour:workspace-v1", "done"))
const page = await context.newPage()
page.setDefaultTimeout(45_000)

const cdp = await context.newCDPSession(page)
const frames = []
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  const file = `f${String(frames.length).padStart(6, "0")}.jpg`
  fs.writeFileSync(path.join(OUT, "frames", file), Buffer.from(data, "base64"))
  frames.push({ file, t: metadata.timestamp })
  await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
})
const marks = []
const mark = (name) => { marks.push({ name, t: Date.now() / 1000 }); console.log("mark", name) }
const shot = (name) => page.screenshot({ path: path.join(OUT, "screenshots", `${name}.jpg`), type: "jpeg", quality: 92 })
const wait = (ms) => page.waitForTimeout(ms)
async function glide(dy, ms) {
  const steps = Math.max(1, Math.round(ms / 16))
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await wait(16) }
}

async function step(name, fn) {
  try { await fn() } catch (e) { console.log("step failed", name, e.message.split("\n")[0]); mark(`${name}-failed`) }
}

await page.goto(BASE, { waitUntil: "networkidle" })
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
await wait(800)

mark("landing")
await shot("01-landing")
await wait(1500)
await page.mouse.move(768, 500)
await glide(1400, 3500)
await wait(800)
await shot("02-landing-harness")
await glide(-1400, 1500)
await wait(500)

mark("start")
await page.getByRole("button", { name: /Try it with sample CVs/ }).first().click()
await wait(900)
await shot("03-start-picker")
await page.locator('[data-sample="demo"]').click()
await page.waitForURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 60_000 })
await page.getByRole("heading", { name: "Customer Success Manager" }).waitFor()
await page.locator("tbody tr").first().waitFor()
mark("csm")
await wait(1800)
await shot("04-candidates")
await wait(1500)

await step("scorecard", async () => {
  await page.locator("tbody tr").filter({ hasText: "Sara Mendes" }).first().click()
  await page.getByText("Fairness receipt").waitFor()
  mark("scorecard")
  await wait(1500)
  await shot("05-scorecard")
  const sheet = page.getByRole("dialog").last()
  const box = await sheet.boundingBox()
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await glide(900, 2500)
  await wait(1200)
  await shot("06-scorecard-evidence")
  await page.keyboard.press("Escape")
  await wait(700)
})

await step("swipe", async () => {
  mark("swipe")
  await page.getByRole("tab", { name: /Shortlist/ }).click()
  await page.getByTestId("swipe-card").waitFor()
  await wait(1500)
  await shot("07-swipe-card")
  await wait(800)
  await page.keyboard.press("ArrowRight"); await wait(1300)
  await page.keyboard.press("ArrowLeft"); await wait(1300)
  await page.keyboard.press("z"); await wait(1000)
  await page.keyboard.press("z"); await wait(1200)
})

await step("popout", async () => {
  mark("popout")
  await page.getByRole("button", { name: "Pop out the console" }).click()
  await wait(1500)
  await shot("08-console-popout")
  await wait(1000)
  await page.getByRole("button", { name: "Dock the console" }).click()
  await wait(1000)
})

await step("rubric", async () => {
  mark("rubric")
  await page.getByRole("tab", { name: "Rubric & rules" }).click()
  await wait(1800)
  await shot("09-rubric")
  await wait(1200)
})

await step("teacher", async () => {
  await page.getByRole("link", { name: /Primary School Teacher/ }).first().click()
  await page.getByRole("heading", { name: /Primary School Teacher/ }).waitFor()
  await wait(1200)
  mark("build")
  await page.getByRole("button", { name: "Build rubric" }).first().click()
  await wait(6000)
  await shot("10-console-live")
  await page.getByRole("button", { name: /Upload CVs/ }).first().waitFor({ timeout: 120_000 })
  await wait(1500)
  mark("built")
  await shot("11-console-done")
  await page.getByRole("tab", { name: "Rubric & rules" }).click()
  await wait(1800)
  await shot("12-rubric-built")
  await wait(1200)
})

await step("ask", async () => {
  await page.getByRole("link", { name: /Customer Success Manager/ }).first().click()
  await page.getByRole("heading", { name: "Customer Success Manager" }).waitFor()
  await page.getByRole("tab", { name: "Ask the agent" }).click()
  await wait(800)
  mark("ask")
  const box = page.getByRole("textbox").last()
  await box.click()
  await box.pressSequentially("Who has the strongest renewal and churn reduction experience?", { delay: 25 })
  await page.keyboard.press("Enter")
  await wait(3000)
  await page.getByText("Working, watch the console").waitFor({ state: "detached", timeout: 120_000 })
  await wait(2500)
  mark("asked")
  await shot("13-ask-agent")
  await wait(1500)
})

await step("icu", async () => {
  await page.getByRole("link", { name: /Registered Nurse/ }).first().click()
  await page.getByRole("heading", { name: /Registered Nurse/ }).waitFor()
  await page.locator("tbody tr").first().waitFor()
  mark("icu")
  await wait(1500)
  await page.locator("tbody tr").filter({ hasText: "Grace Okonkwo" }).first().click()
  await page.getByText("Approved emails").waitFor()
  await page.getByText("Approved emails").scrollIntoViewIfNeeded()
  await wait(1800)
  await shot("14-approved-email")
  await wait(1000)
  await page.keyboard.press("Escape")
  await wait(600)
})

await step("admin", async () => {
  await page.goto(`${BASE}/admin`)
  await page.getByText("Agent runs", { exact: true }).waitFor()
  await wait(3500)
  mark("admin")
  await shot("15-admin-health")
  await page.mouse.move(768, 500)
  await glide(700, 2000)
  await wait(1200)
  await glide(-700, 800)
  await page.getByRole("link", { name: "Run explorer" }).click()
  await page.locator("tbody tr").first().waitFor()
  await wait(1500)
  mark("runs")
  await page.locator('tbody a[href^="/admin/runs/"]').first().click()
  await page.waitForURL(/\/admin\/runs\/.+/)
  await wait(3000)
  await shot("16-run-trace")
  await wait(1000)
  mark("evals")
  await page.getByRole("link", { name: "Evals" }).click()
  await page.getByText("Screening quality suite").waitFor()
  await wait(3000)
  await shot("17-evals")
  await wait(1200)
  mark("settings")
  await page.getByRole("link", { name: /Model & limits/ }).click()
  await wait(2500)
  await shot("18-model-limits")
  await wait(1000)
})

mark("end")
await cdp.send("Page.stopScreencast")
await wait(500)
fs.writeFileSync(path.join(OUT, "timeline.json"), JSON.stringify({ frames, marks }, null, 1))

// Variable frame rate concat list from real timestamps, encoded at 30 fps.
const lines = []
for (let i = 0; i < frames.length; i++) {
  const next = frames[i + 1]?.t ?? frames[i].t + 0.5
  lines.push(`file 'frames/${frames[i].file}'`, `duration ${Math.max(0.001, next - frames[i].t).toFixed(4)}`)
}
lines.push(`file 'frames/${frames.at(-1).file}'`)
fs.writeFileSync(path.join(OUT, "frames.txt"), lines.join("\n"))
await browser.close()
console.log("frames", frames.length, "marks", marks.length)
