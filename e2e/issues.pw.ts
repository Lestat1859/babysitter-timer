import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T17:00:00Z"));
  page.setDefaultTimeout(5000);
});

test("sorties au clavier", async ({ page }) => {
  for (const profil of ["denied", "disabled", "pending", ""]) {
    await page.goto("/inconnue?profil=" + profil);
    await page
      .getByRole(profil ? "button" : "link", {
        name:
          profil === "pending"
            ? "Se déconnecter"
            : profil
              ? "Changer de compte"
              : "Retour à la connexion",
      })
      .press("Enter");
    await expect(page.getByText("Se connecter").first()).toBeVisible();
  }
});

test("R14 R15 garde tierce, ancienne garde et annulation", async ({
  page: p,
}) => {
  await p.goto("/babysitting/edit/third?profil=user&scenario=third");
  await expect(p.getByText("Retour à la liste")).toBeVisible();
  await expect(p.locator("body")).not.toContainText("camille@example.com");
  await p.goto("/?profil=user&scenario=monthly");
  await p.getByText(/Dates à vérifier/).click();
  await expect(p.getByLabel("Date d’arrivée")).toHaveValue("2026-12-05");
  await expect(p.getByLabel("Date de départ")).toHaveValue("2026-12-10");
  await p.getByText("Annuler").click();
  await expect(p.getByText(/Dates à vérifier/)).toBeVisible();
  await p.goto("/babysitting/edit/night?profil=user&scenario=overnight");
  await expect(p.getByText(/4 h 00/)).toBeVisible();
  await p.getByText("Enregistrer les modifications").click();
  await expect(p.locator(".session")).toContainText("juin 2025");
  await p.locator(".session").click();
  await p.getByText("Supprimer cette garde").click();
  const confirmation = p.getByRole("alertdialog");
  await expect(confirmation).toContainText(
    /lea@example.com.*5 juin.*22:00.*02:00/,
  );
  await confirmation.getByRole("button", { name: "Annuler" }).click();
  await expect(p.getByText("Modifier la garde")).toBeVisible();
});
for (const [scenario, values] of [
  ["", ["10 h 30", "3 h 30", "11 h × 12 €/h = 132 €"]],
  ["rates", ["7 h × 12 €/h = 84 €", "4 h × 15 €/h = 60 €", "144 €"]],
  ["seconds", ["3 h × 10,15 €/h = 30,45 €", "42,45 €"]],
  ["legacyRates", ["7 h × 11 €/h = 77 €", "4 h × 15 €/h = 60 €"]],
  ["monthly", ["10 h 30", "Dates à vérifier", "Bilan incomplet"]],
  ["missing", ["Tarif absent", "Bilan incomplet", "10 h 30"]],
] as const)
  test("R08 bilan " + scenario, async ({ page: p }) => {
    await p.goto("/?profil=admin&scenario=" + scenario);
    for (const value of values)
      await expect(p.locator("main")).toContainText(value);
    if (scenario === "monthly" || scenario === "missing")
      await expect(p.getByText("Copier le bilan")).toBeDisabled();
    if (scenario === "monthly") {
      await p.getByLabel("Mois précédent").click();
      await expect(p.locator("main")).toContainText("24 €");
      await expect(p.locator("main")).not.toContainText("Dates à vérifier");
    }
    if (scenario === "legacyRates") {
      await p.getByText("Tarifs", { exact: true }).click();
      for (const date of ["31/12/2026", "19/12/2026"])
        await expect(p.locator("main")).toContainText(date);
    }
  });
for (const [scenario, status] of [
  ["disabledAfterLoad", "Désactivé"],
  ["promotedAfterLoad", "Administrateur"],
]) {
  test("approbation périmée " + status, async ({ page: p }) => {
    await p.goto("/admin?profil=admin&scenario=" + scenario);
    await p.getByText(/zoe@example/).click();
    p.once("dialog", async (d) => {
      expect(d.message()).toContain("plus en attente");
      await d.accept();
    });
    await p.getByText("Accorder l’accès").click();
    await expect(
      p.getByRole("row").filter({ hasText: /zoe@example/ }),
    ).toContainText(status);
  });
}
