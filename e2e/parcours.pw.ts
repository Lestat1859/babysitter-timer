import { test, expect } from "@playwright/test";

test("Parcours", async ({ page }, info) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(7000);
  page.on("pageerror", (error) => console.error(error.message));
  await page.clock.setFixedTime(new Date("2026-12-28T17:00:00Z"));
  async function open(path: string, role = "") {
    await page.goto(path + "?profil=" + role);
  }
  async function save(name: string, marker: string) {
    await expect(page.locator("body")).toContainText(marker);
    await page.mouse.move(0, 0);
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, 0);
    });
    await page.screenshot({
      path: (process.env.CAPTURES_DIR || "docs/captures") + "/" + info.project.name + "/" + name + ".png",
      fullPage: true,
      animations: "disabled",
    });
  }
  await open("/login");
  await save("01-connexion", "Se connecter");
  await open("/", "pending");
  await save("02-validation", "Validation en cours");
  await open("/", "denied");
  await save("03-refus", "permission");
  await open("/inconnue");
  await save("04-erreur", "Page introuvable");
  await open("/", "empty");
  await save("05-accueil-vide", "lea");
  await open("/", "user");
  const menu = page.getByLabel("more actions").first();
  await menu.waitFor();
  await save("06-accueil", "lea");
  await menu.click();
  await page.getByText("Modifier", { exact: true }).first().click();
  await save("07-modification", "Mettre à jour");
  await page.getByRole("button", { name: "Supprimer" }).first().click();
  await save("08-suppression", "Confirmation de suppression");
  await open("/babysitting/add", "user");
  await save("09-ajout", "Enregistrer");
  await open("/", "admin");
  await menu.waitFor();
  await save("10-accueil-admin", "camille");
  await page.getByTestId("AdminPanelSettingsIcon").first().click();
  await expect(page).toHaveURL(/admin$/);
  await save("11-statistiques", "Utilisateurs");
  await page.getByRole("button", { name: "Utilisateurs" }).click();
  await save("12-utilisateurs", "lea@example.com");
  async function dialog(name: string, title: string, add?: string) {
    const trigger = add
      ? page.getByLabel(add, { exact: true })
      : page.getByTestId("EditIcon").first();
    await trigger.click();
    await page.getByRole("dialog").waitFor();
    await save(name, title);
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }
  await dialog(
    "13-ajout-utilisateur",
    "Nouvel utilisateur",
    "Ajouter un utilisateur",
  );
  await dialog("14-edition-utilisateur", "Modifier l'utilisateur");
  await page.getByRole("button", { name: "Tarifs" }).click();
  await save("15-parametres", "Gestion des Tarifs");
  await dialog("16-ajout-tarif", "Nouveau tarif", "Ajouter un tarif");
  await dialog("17-edition-tarif", "Modifier le tarif");
});
