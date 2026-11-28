import { expect, type Page, test } from "@playwright/test"

async function knockedOut(page: Page) {
  const rows = page.locator("table tbody tr").filter({ has: page.getByText("Knocked out", { exact: true }) })
  return (await rows.locator("td:nth-child(2) .font-medium").allInnerTexts()).sort()
}

test.beforeEach(async ({ page }, info) => {
  if (!info.title.includes("guide")) await page.addInitScript(() => localStorage.setItem("ts:tour:workspace-v1", "done"))
})

test("guest can load the sample role and explore the workspace", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: /Try it with sample CVs/ }).first().click()
  await expect(page.getByRole("dialog", { name: "Pick a sample role" })).toBeVisible()
  await page.locator('[data-sample="customer-success"]').click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })

  await expect(page.getByRole("heading", { name: "Customer Success Manager" })).toBeVisible()
  const rows = page.locator("table tbody tr")
  await expect(rows).toHaveCount(5)
  await expect.poll(() => knockedOut(page)).toEqual(["Tom Becker"])

  await page.getByRole("tab", { name: "Rubric & rules" }).click()
  await expect(page.getByText("Knockout rules").first()).toBeVisible()

  await page.getByRole("tab", { name: /Shortlist/ }).click()
  await expect(page.getByText(/4 candidates still to screen/)).toBeVisible()
  await expect(page.getByRole("button", { name: "Shortlist", exact: true })).toBeDisabled()

  await page.getByRole("tab", { name: "Candidates" }).click()
  await page.getByText("Sara Mendes").first().click()
  await expect(page.getByText("Fairness receipt")).toBeVisible()
  await page.getByRole("button", { name: /Show the blind CV/ }).click()
  const blind = page.locator("pre").filter({ hasText: "[CANDIDATE]" })
  await expect(blind).toBeVisible()
  await expect(blind).not.toContainText("sara.mendes@example.com")
  await page.keyboard.press("Escape")

  await page.goto("/admin")
  await expect(page.getByText(/Reviewer view/)).toBeVisible()
  await expect(page.getByText("Agent runs", { exact: true })).toBeVisible()
  await page.getByRole("link", { name: "Evals" }).click()
  await expect(page.getByText("Screening quality suite")).toBeVisible()
})

test("the same harness serves other professions (ICU nursing sample)", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: /Try it as a guest with sample CVs/ }).click()
  await page.locator('[data-sample="icu-nurse"]').click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })
  await expect(page.getByRole("heading", { name: /Registered Nurse/ })).toBeVisible()
  await expect(page.locator("table tbody tr")).toHaveCount(5)
  await expect.poll(() => knockedOut(page)).toEqual(["Ahmed Raza", "Chloe Martin"])
})

test("first-run guide walks through the workspace and can be reopened", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: /Try it as a guest with sample CVs/ }).click()
  await page.locator('[data-sample="senior-accountant"]').click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })
  const guide = page.getByRole("dialog", { name: /Guide:/ })
  await expect(guide).toContainText("Welcome to TalentScope")
  for (const title of ["Your next step", "Rubric & rules", "Candidates", "Shortlist by swiping", "Ask the agent", "Watch it work", "You're set"]) {
    await guide.getByRole("button", { name: "Next" }).click()
    await expect(guide).toContainText(title)
  }
  await guide.getByRole("button", { name: "Start" }).click()
  await expect(guide).toBeHidden()
  await page.reload()
  await expect(page.getByRole("heading", { name: /Senior Accountant/ })).toBeVisible()
  await page.waitForTimeout(1200)
  await expect(guide).toBeHidden()
  await page.getByRole("button", { name: "Show the guide" }).click()
  await expect(guide).toContainText("Welcome to TalentScope")
})

test("full demo workspace has a role at every step and swiping works without the model", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: /Try it as a guest with sample CVs/ }).click()
  await page.locator('[data-sample="demo"]').click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 45_000 })
  await expect(page.getByRole("heading", { name: "Customer Success Manager" })).toBeVisible()
  for (const role of ["Primary School Teacher (Year 3)", "Senior Accountant", "Registered Nurse"]) {
    await expect(page.getByRole("link", { name: new RegExp(role.replace(/[()]/g, "\\$&")) }).first()).toBeVisible()
  }

  await expect(page.locator("tbody tr").first()).toContainText("Sara Mendes")
  await page.getByRole("tab", { name: /Shortlist/ }).click()
  const card = page.getByTestId("swipe-card")
  await expect(card).toContainText("Sara Mendes")
  await expect(card).toContainText("Non negotiables")
  await expect(page.getByTestId("swipe-deck")).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(card).not.toContainText("Sara Mendes")
  await page.keyboard.press("z")
  await expect(card).toContainText("Sara Mendes")

  await page.getByRole("button", { name: "Pop out the console" }).click()
  await expect(page.getByRole("region", { name: "Agent console (floating)" })).toBeVisible()
  await page.getByRole("button", { name: "Dock the console" }).click()
  await expect(page.getByRole("region", { name: "Agent console (floating)" })).toBeHidden()
  await expect(page.getByRole("separator", { name: "Resize the console" })).toBeVisible()

  await page.getByRole("link", { name: /Registered Nurse/ }).first().click()
  await page.getByRole("tab", { name: /Shortlist/ }).click()
  await expect(page.getByText("Grace Okonkwo").first()).toBeVisible()
})
