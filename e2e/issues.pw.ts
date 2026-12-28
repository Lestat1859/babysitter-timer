import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T17:00:00Z"));
  page.setDefaultTimeout(5000);
});

test("liens directs et suppression annulée", async ({ page }) => {
  await page.goto("/babysitting/edit/s19?profil=user");
  await page.reload();
  const body = page.locator("body");
  await expect(body).toContainText("18:00");
  await page.getByRole("button", { name: "Supprimer" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    /lea@example.com.*19 décembre.*18:00.*21:30/,
  );
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(body).toContainText("Mettre à jour");
  await page.goto("/babysitting/edit/absente?profil=user");
  await page.getByText("Retour à la liste").click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/babysitting/add?profil=user");
  await expect(
    page.getByRole("button", { name: "Enregistrer" }),
  ).toBeDisabled();
  await expect(body).toContainText("Le départ doit être après");
  await page.goto("/admin?profil=admin");
  await page.reload();
  await expect(body).toContainText("Total utilisateurs");
});

test("durées et période", async ({ page }) => {
  await page.goto("/?profil=admin");
  const body = page.locator("body");
  for (const value of ["10 h 30", "3 h 30", "11 h facturées à 12 €/h = 132 €"])
    await expect(body).toContainText(value);
  await expect(page.locator("#month-button-11")).toBeInViewport({
    ratio: 0.99,
  });
  for (const name of ["Juin", "Juil."]) {
    const button = page.getByRole("button", { name, exact: true });
    await button.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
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

test("deux tarifs, arrondis par groupe", async ({ page }) => {
  await page.goto("/?profil=admin&scenario=rates");
  for (const value of [
    "7 h facturées à 12 €/h = 84 €",
    "4 h facturées à 15 €/h = 60 €",
    "144 €",
  ])
    await expect(page.locator("body")).toContainText(value);
});

test("demandes et anciens profils", async ({ page }) => {
  await page.goto("/admin?profil=admin&scenario=approval");
  await page.getByRole("button", { name: "Utilisateurs" }).click();
  const cards = page.locator(".MuiCard-root");
  await expect(cards.first()).toContainText("zoe@example.com");
  await expect(cards.first()).toContainText("En attente");
  await page
    .getByRole("button", { name: "Approuver comme utilisateur" })
    .click();
  await expect(cards.filter({ hasText: "zoe@example.com" })).toContainText(
    "Actif",
  );
  await expect(cards.filter({ hasText: "zoe@example.com" })).toContainText(
    "Utilisateur",
  );
  await expect(cards.filter({ hasText: "ancien@example.com" })).toContainText(
    "Désactivé",
  );
});

test("dates françaises en édition", async ({ page }) => {
  await page.goto("/admin?profil=admin&scenario=dates");
  await page.getByRole("button", { name: "Tarifs" }).click();
  await page.getByTestId("EditIcon").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Du 05/04/2026 au 04/05/2027 inclus");
  await expect(dialog).toContainText("lea@example.com · Prioritaire");
});

test("garde de nuit et retour à juin 2025 après édition", async ({ page }) => {
  await page.goto("/?profil=user&scenario=overnight");
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "2025" }).click();
  await expect(page.getByRole("listbox", { includeHidden: true })).toHaveCount(
    0,
  );
  const june = page.getByRole("button", { name: "Juin", exact: true });
  await june.press("Enter");
  await page.getByLabel("more actions").first().click();
  await page.getByText("Modifier", { exact: true }).first().click();
  await expect(page.locator("body")).toContainText("4h 0min");
  await page.getByRole("button", { name: "Mettre à jour" }).click();
  await expect(june).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("combobox")).toContainText("2025");
  await expect(page.getByLabel("more actions").first()).toBeVisible();
});

test("secondes historiques et tarifs décimaux", async ({ page }) => {
  await page.goto("/?profil=admin&scenario=seconds");
  const body = page.locator("body");
  await expect(body).toContainText("3 h facturées à 10.15 €/h = 30.45 €");
  await expect(body).toContainText("42.45 €");
});

for (const [scenario, status] of [
  ["disabledAfterLoad", "Désactivé"],
  ["promotedAfterLoad", "Admin"],
]) {
  test(
    "approbation périmée après changement de statut " + status,
    async ({ page }) => {
      await page.goto("/admin?profil=admin&scenario=" + scenario);
      await page.getByRole("button", { name: "Utilisateurs" }).click();
      await page
        .getByRole("button", { name: "Approuver comme utilisateur" })
        .click();
      await expect(
        page.getByText("Cette demande n’est plus en attente."),
      ).toBeVisible();
      await expect(
        page.locator(".MuiCard-root").filter({ hasText: "zoe@example.com" }),
      ).toContainText(status);
    },
  );
}

test("tarifs historiques et ISO sur l’accueil et dans l’administration", async ({page}) => {
  await page.goto("/?profil=admin&scenario=legacyRates");
  await expect(page.locator("body")).toContainText("7 h facturées à 11 €/h = 77 €");
  await expect(page.locator("body")).toContainText("4 h facturées à 15 €/h = 60 €");
  await page.goto("/admin?profil=admin&scenario=legacyRates");
  await page.getByRole("button", {name: "Tarifs"}).click();
  await expect(page.locator("body")).toContainText("31/12/2026");
  await expect(page.locator("body")).toContainText("19/12/2026");
});

test("total du mois initial et anciennes gardes sur plusieurs jours", async ({page}) => {
  await page.goto("/?profil=admin&scenario=monthly");
  const body = page.locator("body");
  await expect(body).toContainText("10 h 30");
  await expect(body).toContainText("3 h 30");
  await expect(body).toContainText("132 €");
  await expect(body).toContainText("Dates à vérifier");
  await page.locator("#month-button-10").click();
  await expect(body).toContainText("2 h 00");
  await expect(body).toContainText("24 €");
  await expect(body).not.toContainText("Dates à vérifier");
});
