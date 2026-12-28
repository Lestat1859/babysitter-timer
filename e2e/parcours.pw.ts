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
      path:
        (process.env.CAPTURES_DIR || "node_modules/.cache/captures") +
        "/" +
        info.project.name +
        "/" +
        name +
        ".png",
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
  await save("05-accueil-vide", "Aucune garde");
  await open("/", "user");
  await save("06-accueil", "Reprendre");
  await page.locator(".session").first().click();
  await save("07-modification", "Modifier la garde");
  await open("/babysitting/add", "user");
  await save("09-ajout", "Nouvelle garde");
  await open("/", "admin");
  await save("10-accueil-admin", "132 €");
  await page.getByText("Statistiques", { exact: true }).click();
  await save("11-statistiques", "Comptes actifs");
  await page.getByText("Utilisateurs", { exact: true }).click();
  await save("12-utilisateurs", "lea@example.com");
  async function dialog(name: string, button: string, title: string) {
    const trigger = page.getByRole("button", { name: button }).first();
    await trigger.click();
    await page.getByRole("dialog").waitFor();
    await save(name, title);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
  await dialog("13-ajout-utilisateur", "Ajouter un compte", "UID Firebase");
  await dialog(
    "14-edition-utilisateur",
    "lea@example.com",
    "Modifier le compte",
  );
  await page.getByText("Tarifs", { exact: true }).click();
  await save("15-parametres", "Tarifs horaires");
  await dialog("16-ajout-tarif", "Nouveau tarif", "Prix");
  await dialog("17-edition-tarif", "lea@example.com", "Modifier le tarif");
});
