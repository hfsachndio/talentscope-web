import { expect, type Page, test } from "@playwright/test"

/**
 * LIVE agent runs against production Gemini — proves the harness is job-agnostic end to end.
 * Spends real (free-tier) model quota, so it only runs when RUN_LIVE_AGENT=1
 * (nightly, manual dispatch, or a commit tagged [live]).
 */
test.skip(process.env.RUN_LIVE_AGENT !== "1", "live agent runs are opt-in")
test.setTimeout(420_000)
test.describe.configure({ mode: "serial" })   // one live run at a time: free-tier per-minute limits
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("ts:tour:workspace-v1", "done")) })

async function rubricText(page: Page) {
  await page.getByRole("tab", { name: "Rubric & rules" }).click()
  const fields = page.locator("textarea, input")
  await expect(fields.first()).toBeVisible()
  return (await fields.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).join(" | ")
}

async function guestSample(page: Page, key: string) {
  await page.goto("/")
  await page.getByRole("button", { name: /Try it with sample CVs/ }).first().click()
  await page.locator(`[data-sample="${key}"]`).click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })
}

test("ICU nurse: rubric in clinical vocabulary → blind screening → evidence-backed shortlist", async ({ page }) => {
  await guestSample(page, "icu-nurse")
  await page.getByRole("button", { name: "Build rubric" }).first().click()
  await expect(page.getByText("Build rubric finished")).toBeVisible({ timeout: 180_000 })
  expect(await rubricText(page)).toMatch(/ventilat|critical care|intensive care|icu|haemodynamic|hemodynamic|deteriorat/i)

  await page.getByRole("tab", { name: "Candidates" }).click()
  await page.getByRole("button", { name: /Screen 3 candidates/ }).click()
  await expect(page.getByText("Screen candidates finished")).toBeVisible({ timeout: 240_000 })

  const first = page.locator("table tbody tr").first()
  await expect(first).toContainText("Grace Okonkwo")            // labelled strongest fit
  await first.click()
  await expect(page.getByText("Scorecard")).toBeVisible()
  await expect(page.locator("blockquote").first()).toBeVisible() // verbatim CV evidence
  await page.keyboard.press("Escape")

  // swipe deck: best match first, → shortlists it
  await page.getByRole("tab", { name: /Shortlist/ }).click()
  const card = page.getByTestId("swipe-card")
  await expect(card).toContainText("Grace Okonkwo")
  await expect(card).toContainText("Non-negotiables")
  await expect(page.getByTestId("swipe-deck")).toBeFocused()
  const state = () => page.evaluate(() => JSON.stringify({
    card: document.querySelector("[data-testid=swipe-card]")?.getAttribute("aria-label"),
    dialogs: [...document.querySelectorAll("[role=dialog],[role=alertdialog],[aria-label^='Guide:']")].map((d) => `${d.getAttribute("role")}:${d.getAttribute("data-state")}:${(d.getAttribute("aria-label") ?? d.textContent ?? "").slice(0, 40)}`),
    active: `${document.activeElement?.tagName}:${document.activeElement?.getAttribute("data-testid")}`,
    toasts: [...document.querySelectorAll("[data-sonner-toast]")].map((t) => (t.textContent ?? "").slice(0, 60)),
  }))
  console.log("before swipe", await state())
  page.on("console", (m) => { if (m.type() === "error") console.log("browser error:", m.text()) })
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(1500)
  console.log("after swipe", await state())
  await expect(card).not.toContainText("Grace Okonkwo")
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(card).toContainText("Grace Okonkwo")
  await page.getByRole("button", { name: "Shortlist", exact: true }).click()
  await expect(page.getByText("Grace Okonkwo").last()).toBeVisible()
})

test("custom role from scratch: primary school teacher", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: "Continue as guest" }).click()
  await expect(page).toHaveURL(/\/app/, { timeout: 30_000 })
  await page.goto("/app/roles/new")
  await page.getByLabel("Job title").fill("Primary School Teacher (Year 4)")
  await page.getByLabel("Job description").fill(
    "Oakridge Primary (fictional) is hiring a Year 4 class teacher. You will plan and deliver engaging lessons across " +
    "the national curriculum, assess pupil progress and adapt teaching for pupils with special educational needs, " +
    "keep children safe in line with safeguarding policy, build strong relationships with parents, and contribute to " +
    "after-school clubs. Requirements: qualified teacher status, 2+ years of classroom experience in primary schools, " +
    "strong behaviour management. Nice to have: experience leading a subject (e.g. maths or reading).")
  await page.getByRole("button", { name: "Create role" }).click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })
  await page.getByRole("button", { name: "Build rubric" }).first().click()
  await expect(page.getByText("Build rubric finished")).toBeVisible({ timeout: 180_000 })
  expect(await rubricText(page)).toMatch(/classroom|lesson|pupil|curriculum|safeguard|behaviour|teaching/i)
})
