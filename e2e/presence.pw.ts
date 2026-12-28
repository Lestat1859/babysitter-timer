import { test, expect } from "@playwright/test";

test("la frise progresse puis ouvre la modification", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-19T18:00Z") });
  await page.goto("/?profil=admin");
  const row = page.locator(".session").first();
  await expect(row).toContainText("En cours");
  const fill = row.locator(".presence-fill");
  const width = () => fill.evaluate((el) => el.getBoundingClientRect().width);
  const initial = await width();
  await page.clock.fastForward("00:30:00");
  await expect.poll(width).toBeGreaterThan(initial);
  await page.clock.fastForward("02:00:00");
  await expect(row).not.toContainText("En cours");
  await fill.click();
  await expect(page.getByText("Modifier la garde")).toBeVisible();
});
