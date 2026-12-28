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

test("le survol souligne la durée sans masquer la piste", async ({ page, isMobile }) => {
  test.skip(isMobile, "Survol à la souris");
  await page.clock.setFixedTime(new Date("2026-12-28T15:00Z"));
  await page.goto("/?profil=user");
  const row = page.locator(".session").first();
  for (const theme of ["clair", "sombre"]) {
    if (theme === "sombre")
      await page.getByRole("button", { name: "Thème" }).click();
    await row.scrollIntoViewIfNeeded();
    const before = await row.boundingBox();
    await row.hover();
    await expect(row).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(row.locator("b")).not.toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
    expect(await row.boundingBox()).toEqual(before);
  }
});
