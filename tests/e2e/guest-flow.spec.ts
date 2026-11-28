import { expect, test } from "@playwright/test"

/**
 * Full reviewer path without spending model quota: guest session → sample role (pre-labelled
 * facts, deterministic knockouts) → workspace tabs → candidate detail → read-only admin.
 */
test("guest can load the sample role and explore the workspace", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: /Try it with sample CVs/ }).first().click()
  await expect(page).toHaveURL(/\/app\/roles\/[0-9a-f-]+/, { timeout: 30_000 })

  await expect(page.getByRole("heading", { name: "AI Solutions Engineer" })).toBeVisible()
  const rows = page.locator("table tbody tr")
  await expect(rows).toHaveCount(6)
  await expect(page.getByText("Knocked out")).toHaveCount(2)        // Mei (min years) + Fatima (notice, skills)

  await page.getByRole("tab", { name: "Rubric & rules" }).click()
  await expect(page.getByText("Knockout rules").first()).toBeVisible()

  await page.getByRole("tab", { name: "Pipeline" }).click()
  await expect(page.getByText("Shortlisted").first()).toBeVisible()

  await page.getByRole("tab", { name: "Candidates" }).click()
  await page.getByText("Ayesha Rahman").first().click()
  await expect(page.getByText("Fairness receipt")).toBeVisible()
  await page.getByRole("button", { name: /Show the blind CV/ }).click()
  const blind = page.locator("pre").filter({ hasText: "[CANDIDATE]" })
  await expect(blind).toBeVisible()
  await expect(blind).not.toContainText("ayesha.rahman@example.com")
  await page.keyboard.press("Escape")

  await page.goto("/admin")
  await expect(page.getByText(/Reviewer view/)).toBeVisible()
  await expect(page.getByText("Agent runs", { exact: true })).toBeVisible()
  await page.getByRole("link", { name: "Evals" }).click()
  await expect(page.getByText("Screening quality suite")).toBeVisible()
})
