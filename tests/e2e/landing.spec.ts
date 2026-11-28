import { expect, test } from "@playwright/test"

test("landing explains the product and offers a no-signup path", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("shortlist you can")
  await expect(page.getByRole("button", { name: /Try it with sample CVs/ }).first()).toBeVisible()
  await expect(page.getByText("A real agent harness")).toBeVisible()
  for (const sub of ["rubric-builder", "outreach-writer", "interview-kit-writer", "pool-researcher"]) {
    await expect(page.getByText(sub, { exact: true }).first()).toBeVisible()
  }
})

test("protected areas redirect to sign-in", async ({ page }) => {
  await page.goto("/app")
  await expect(page).toHaveURL(/\/login\?next=%2Fapp/)
  await expect(page.getByRole("button", { name: /Continue as guest/ })).toBeVisible()
})

test("agent API is healthy", async ({ request }) => {
  const res = await request.get(process.env.E2E_AGENT_URL ?? "https://talentscope-agent.vercel.app/health")
  expect(res.ok()).toBeTruthy()
  const body = await res.json()
  expect(body).toMatchObject({ status: "ok", database: true, ai_configured: true })
})
