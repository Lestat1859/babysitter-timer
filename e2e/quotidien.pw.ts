import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T15:00Z"));
});
test("R01 R13 R16 navigation", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 780 });
  await p.goto("/admin?profil=user");
  await expect(p.getByRole("heading", { name: "Mes gardes" })).toBeVisible();
  await expect(p.locator("nav")).toHaveCount(0);
  await p.goto("/?profil=admin");
  const account = p.getByRole("button", { name: "Compte" });
  await account.click();
  await p.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await p.getByRole("button", { name: "Thème" }).click();
  for (const name of ["Utilisateurs", "Tarifs", "Statistiques", "Bilan"]) {
    await p.getByRole("link", { name, exact: true }).click();
    await p.reload();
    await expect(p.locator("nav [aria-current]")).toHaveText(name);
    await expect(p.locator('[aria-label="Thème"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await p.goBack();
  await expect(p.locator("nav [aria-current]")).toHaveText("Statistiques");
});
test("R02–05 erreur, double envoi, reprise, nuit et correction", async ({
  page: p,
}) => {
  await p.goto("/?profil=user&scenario=retry");
  const date = p.getByLabel("Date d’arrivée"),
    a = p.getByLabel("Arrivée", { exact: true }),
    b = p.getByLabel("Départ", { exact: true });
  await date.fill("2025-02-01");
  await a.fill("18:30");
  await b.fill("22:15");
  const save = p.getByRole("button", { name: "Enregistrer la garde" });
  await save.click();
  await expect(p.getByRole("alert")).toContainText("Réessayez");
  await expect(a).toHaveValue("18:30");
  await save.dblclick();
  await expect(
    p.getByRole("status").filter({ hasText: "Garde enregistrée" }),
  ).toContainText("3 h 45");
  await p.reload();
  await expect(p.locator(".session")).toHaveCount(1);
  await date.fill("2027-01-02");
  await p.getByText("Reprendre", { exact: false }).click();
  await expect(date).toHaveValue("2027-01-02");
  await a.fill("18:00");
  await b.fill("01:00");
  await save.click();
  await expect(p.getByRole("alert")).toContainText("lendemain");
  await p.getByText("Départ le lendemain", { exact: true }).click();
  await save.click();
  await expect(p.locator(".session")).toContainText("7 h 00");
  await expect(p.locator(".session")).toContainText("Lendemain");
  await p.locator(".session").press("Enter");
  await expect(p.getByText("Modifier la garde")).toBeVisible();
  await date.fill("2026-03-01");
  await p.getByText("Enregistrer les modifications").click();
  await expect(p.locator(".session")).toContainText("1 mars");
});
test("R06 R07 R08 R09 bilan et copie", async ({ page: p }) => {
  await p.clock.setFixedTime(new Date("2027-01-03T12:00Z"));
  await p.goto("/?profil=admin&scenario=rates");
  await p.getByText("Mois dernier").click();
  await p.getByText("Mois dernier").click();
  await expect(p.locator("main")).toContainText("décembre 2026");
  const person = p.getByLabel("Personne");
  await person.selectOption("lea");
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (t: string) => {
          if (sessionStorage.copy) throw Error();
          sessionStorage.copy = t;
        },
      },
    }),
  );
  const copy = p.getByText("Copier le bilan");
  await copy.click();
  await expect(p.getByText("Bilan copié")).toBeVisible();
  await copy.click();
  const text = await p.evaluate(() => sessionStorage.copy);
  expect(text).toContain("144 €");
  await expect(p.locator("textarea")).toHaveValue(text);
  await person.selectOption("camille");
  await expect(copy).toBeDisabled();
  await expect(p.locator("textarea")).toHaveCount(0);
  await p.getByText("Ajouter", { exact: true }).click();
  await expect(p.locator("form")).toContainText("camille@example.com");
  await p.getByLabel("Arrivée", { exact: true }).fill("09:00");
  await p.getByLabel("Départ", { exact: true }).fill("11:00");
  await p.getByText("Enregistrer la garde").click();
  await expect(p.locator(".session")).toHaveCount(1);
  await p.reload();
  await expect(person).toHaveValue("camille");
  await expect(p.locator(".session")).toContainText("2 h 00");
});
test("R10 R12 demandes et filtres", async ({ page: p }) => {
  await p.goto("/admin/utilisateurs?profil=admin&scenario=approval");
  await p.getByLabel("Recherche").fill("LEA");
  await p.getByRole("link", { name: "Statistiques" }).click();
  await expect(p.getByText("Administrateurs 2")).toBeVisible();
  await p.getByText(/zoe@example/).click();
  await p.getByText("Accorder l’accès").click();
  await expect(p.getByText("Aucune demande en attente")).toBeVisible();
  await p.getByText("Comptes actifs 3").click();
  await expect(p.getByLabel("Recherche")).toHaveValue("");
  await expect(p.getByText(/zoe@example/)).toHaveCount(1);
  await p.getByText(/lea@example/).click();
  await expect(p.getByText("Supprimer le profil")).toHaveCount(0);
  await p.getByLabel("Actif", { exact: true }).uncheck();
  p.once("dialog", (d) => d.accept());
  await p.getByText("Enregistrer").click();
  await expect(p.getByText(/lea@example/)).toHaveCount(0);
  await p.getByRole("link", { name: "Bilan", exact: true }).click();
  await expect(p.locator(".session")).toHaveCount(3);
});
test("R11 conflit inclusif", async ({ page: p }) => {
  await p.goto("/admin/tarifs?profil=admin&scenario=dates");
  await p.getByText("Nouveau tarif").click();
  const dialog = p.getByRole("dialog");
  await dialog.getByLabel("Périmètre").selectOption("lea");
  await dialog.getByLabel("Prix").fill("13,25");
  await dialog.getByLabel("Début").fill("2027-05-04");
  await dialog.getByText("Enregistrer").click();
  await expect(dialog.getByRole("alert")).toContainText("04/05/2027");
  await dialog.getByLabel("Début").fill("2027-05-05");
  await dialog.getByText("Enregistrer").click();
  await expect(dialog).toHaveCount(0);
  await p.getByLabel("En cours uniquement").click();
  await expect(p.getByLabel("En cours uniquement")).not.toBeChecked();
  await expect(p.getByText(/13,25/)).toBeVisible();
});
test("recette responsive, thèmes, cibles et zoom 200 %", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  for (const colorScheme of ["light", "dark"] as const) {
    await p.emulateMedia({ colorScheme });
    for (const path of [
      "/?profil=user",
      "/?profil=admin",
      "/admin/utilisateurs?profil=admin",
      "/admin/statistiques?profil=admin",
      "/admin/tarifs?profil=admin",
    ]) {
      await p.goto(path);
      await expect(p.locator(".daily." + colorScheme + " h1")).toBeVisible();
      await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const violations = await p.evaluate(async () => {
        const result = await (window as any).axe.run(".daily", {
          runOnly: ["color-contrast", "label", "button-name", "link-name"],
        });
        return result.violations.map((v: any) => [
          v.id,
          v.nodes.map((n: any) => n.target),
        ]);
      });
      expect(violations).toEqual([]);
      for (const width of [320, 390, 768, 1280, 640]) {
        await p.setViewportSize({ width, height: 800 });
        await p.evaluate(
          (zoom) => (document.body.style.zoom = zoom),
          width === 640 ? "2" : "1",
        );
        const issues = await p.evaluate(() => {
          const errors = [];
          if (document.documentElement.scrollWidth > innerWidth)
            errors.push("débordement " + document.documentElement.scrollWidth);
          for (const el of document.querySelectorAll(
            ".daily :is(button,a,select,input:not([type=checkbox]),.check)",
          )) {
            const r = el.getBoundingClientRect();
            if (r.width < 43.9 || r.height < 43.9)
              errors.push(el.outerHTML.slice(0, 100));
          }
          return errors;
        });
        expect(issues, path + " " + colorScheme + " " + width).toEqual([]);
      }
    }
  }
});
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T15:00Z"));
});
test("R01 R15 droits, panne puis nouvelle lecture, changement de compte", async ({
  page: p,
}) => {
  await p.goto("/?profil=admin&scenario=readError");
  await p.getByText("Réessayer").click();
  await expect(p.locator("main")).toContainText("132 €");
  await p.getByLabel("Compte").click();
  await p.getByText("Se déconnecter").click();
  await expect(p.getByText("Se connecter").first()).toBeVisible();
  await p.goto("/?profil=user");
  await expect(p.getByText("Mes gardes")).toBeVisible();
  await expect(p.locator("main")).not.toContainText("€");
  await p.goto("/admin/tarifs?profil=disabled");
  await expect(p.getByText("Changer de compte")).toBeVisible();
  await expect(p.locator(".daily")).toHaveCount(0);
});
test("association après connexion et UID unique", async ({ page: p }) => {
  await p.goto("/admin/utilisateurs?profil=admin");
  await p.getByText("Ajouter un compte").click();
  const dialog = p.getByRole("dialog");
  await dialog.getByLabel("UID").fill("lea");
  await dialog.getByLabel("E-mail").fill("autre@example.com");
  await dialog.getByText("Enregistrer").click();
  await expect(dialog.getByRole("alert")).toContainText("déjà associé");
  await dialog.getByLabel("UID").fill("inconnu");
  await dialog.getByText("Enregistrer").click();
  await expect(dialog.getByRole("alert")).toContainText("se connecter");
  await dialog.getByLabel("UID").fill("sam");
  await dialog.getByText("Enregistrer").click();
  await expect(dialog.getByRole("alert")).toContainText("correspond");
  await dialog.getByLabel("E-mail").fill("sam@example.com");
  await dialog.getByText("Enregistrer").click();
  await expect(
    p.getByRole("row").filter({ hasText: /sam@example.com/ }),
  ).toContainText("Utilisateur");
  await p.getByText(/sam@example.com/).click();
  await p.getByText("Supprimer le profil").click();
  await p
    .getByRole("alertdialog")
    .getByRole("button", { name: "Confirmer la suppression" })
    .click();
  await expect(p.getByText(/sam@example.com/)).toHaveCount(0);
});
test("R07 R09 homonymes et arrivée sans période", async ({ page: p }) => {
  await p.clock.setFixedTime(new Date("2026-12-28T15:00Z"));
  await p.goto("/?profil=admin&scenario=ambiguous");
  await expect(p.getByText("Dates à vérifier hors période")).toBeVisible();
  await expect(p.locator(".totals")).toContainText("132 €");
  const person = p.getByLabel("Personne");
  await person.selectOption("twin");
  await expect(p.getByText("Aucune garde ce mois-ci")).toBeVisible();
  await person.selectOption("lea");
  const selected = await person.locator("option:checked").innerText();
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: null }),
  );
  await p.getByText("Copier le bilan").click();
  const text = await p.locator("textarea").inputValue();
  expect(text).toContain(selected);
  expect(text).toContain("compte");
});

test("refuser le retrait si une garde vient d’être ajoutée", async ({
  page,
}) => {
  await page.goto("/admin/utilisateurs?profil=admin&scenario=lateSession");
  await page.getByText(/sam@example.com/).click();
  await page.getByText("Supprimer le profil").click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Confirmer la suppression" })
    .click();
  await expect(page.getByRole("alert")).toContainText("Historique associé");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Annuler" })
    .click();
  await expect(page.getByText(/sam@example.com/)).toBeVisible();
});

test("les erreurs de connexion décrivent les champs concernés", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByLabel("E-mail")).toHaveAccessibleDescription(
    "L'email est requis",
  );
  await expect(page.getByLabel("Mot de passe")).toHaveAccessibleDescription(
    "Le mot de passe est requis",
  );
});
test("une fermeture accidentelle conserve la saisie et le focus revient au déclencheur", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/admin/tarifs?profil=admin");
  const trigger = page.getByRole("button", { name: "Nouveau tarif" });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const price = dialog.getByLabel("Prix");
  await price.fill("14,25");
  page.once("dialog", async (d) => {
    expect(d.message()).toContain("Abandonner");
    await d.dismiss();
  });
  await page.keyboard.press("Escape");
  await expect(price).toHaveValue("14,25");
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await page.evaluate(async () =>
    (
      await (window as any).axe.run('[role="dialog"]', {
        runOnly: ["color-contrast", "label", "button-name", "aria-dialog-name"],
      })
    ).violations.map((v: any) => v.id),
  );
  expect(violations).toEqual([]);
  page.once("dialog", (d) => d.accept());
  await dialog.getByRole("button", { name: "Annuler" }).click();
  await expect(trigger).toBeFocused();
});

test("les skeletons suivent la page et disparaissent à la réception des données", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, profile, layout] of [
    ["/", "user", ".columns"],
    ["/", "admin", ".period"],
    ["/admin/utilisateurs", "admin", ".filters"],
    ["/admin/tarifs", "admin", ".filters"],
    ["/admin/statistiques", "admin", ".counts"],
    ["/babysitting/add", "user", ".pair"],
  ]) {
    await page.goto(path + "?profil=" + profile + "&scenario=loading");
    const status = page
      .getByRole("status")
      .filter({ hasText: "Chargement des données" });
    const first = status.locator(layout + ' [data-slot="skeleton"]').first();
    await expect(first).toBeVisible();
    await expect(first).toHaveCSS("animation-name", "none");
    await expect(status.locator("button,input,select")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.evaluate(() =>
      window.dispatchEvent(new Event("sessions-ready")),
    );
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
    await expect(
      page.locator("main").getByRole("heading").first(),
    ).toBeVisible();
  }
});
