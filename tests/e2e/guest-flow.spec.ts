import { expect, type Page, test } from "@playwright/test"

/** Names in the candidate table whose row carries the "Knocked out" badge. */
async function knockedOut(page: Page) {
  const rows = page.locator("table tbody tr").filter({ has: page.getByText("Knocked out", { exact: true }) })
  return (await rows.locator("td:nth-child(2) .font-medium").allInnerTexts()).sort()
}

/**
 * Full reviewer path without spending model quota: guest session → sample-role picker (pre-labelled
 * facts, deterministic knockouts) → workspace tabs → candidate detail → read-only admin.
 */
test("guest can load the sample role and explore the workspace", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: /Try it with sample CVs/ }).first().click()
  await expect(page.getByText("Pick a sample role")).toBeVisible()
  await page.locator('[data-sample="customer-success"]').click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })

  await expect(page.getByRole("heading", { name: "Customer Success Manager" })).toBeVisible()
  const rows = page.locator("table tbody tr")
  await expect(rows).toHaveCount(5)
  await expect.poll(() => knockedOut(page)).toEqual(["Tom Becker"])   // 12-week notice vs 6 max

  await page.getByRole("tab", { name: "Rubric & rules" }).click()
  await expect(page.getByText("Knockout rules").first()).toBeVisible()

  await page.getByRole("tab", { name: "Pipeline" }).click()
  await expect(page.getByText("Shortlisted").first()).toBeVisible()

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
  await expect.poll(() => knockedOut(page)).toEqual(["Ahmed Raza", "Chloe Martin"])  // no ACLS · 1 year
})
