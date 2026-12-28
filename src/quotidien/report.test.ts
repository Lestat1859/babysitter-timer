import { test, expect } from "vitest";
import { report, selectOwner, conflict } from "./report";
import { instant } from "./calendar";
const shifts = [70, 80].map((n, i) => {
  const arrivalDate = instant("2026-12-0" + (i + 1), "18:00");
  return {
    arrivalDate,
    departureDate: new Date(+arrivalDate + n * 60000 + 25000),
    userId: "a",
    id: String(i),
    duration: {},
  };
});
const base = { begin: "2026-01-01", price: 12, id: "base" };
const personal = {
  begin: "2026-12-02",
  end: "2026-12-02",
  price: 13,
  userId: "a",
  id: "a",
};
test("R08 arrondir après regroupement des minutes par prix", () => {
  expect(report(shifts, [base])).toMatchObject({
    total: 3600,
    hours: 3,
    real: 150,
  });
  expect(report(shifts, [base, personal])).toMatchObject({
    total: 5000,
    hours: 4,
  });
  expect(report(shifts, [base, { ...personal, price: 12 }]).total).toBe(3600);
  expect(report(shifts, [personal]).issues.size).toBe(1);
  expect(report(shifts, [base, base]).issues.size).toBe(2);
  expect(
    report(
      [
        {
          ...shifts[0],
          arrivalDate: instant("2026-12-31", "22:00"),
          departureDate: instant("2027-01-01", "01:00"),
        },
      ],
      [base],
    ).total,
  ).toBe(3600);
});
test("restaurer par UID, sinon privilégier un historique du mois", () => {
  const people = [
    { uid: "b", email: "x" },
    { uid: "a", email: "x" },
  ];
  expect(selectOwner(people, shifts, "2026-12", "missing")?.uid).toBe("a");
  expect(selectOwner(people, shifts, "2026-12", "b")?.uid).toBe("b");
});
test("R11 fin inclusive, année et scopes", () => {
  const old = { ...base, end: "2026-12-31" };
  expect(
    conflict([old], { ...base, id: "new", begin: "2027-01-01" }),
  ).toBeUndefined();
  expect(conflict([old], { ...base, id: "new", begin: old.end })).toBe(old);
  expect(conflict([base], personal)).toBeUndefined();
});
test("une nouvelle garde longue utilise les minutes réelles enregistrées", () => {
  const long = {
    ...shifts[0],
    departureDate: instant("2026-12-03", "19:00"),
    duration: { minutes: 2940 },
  };
  expect(report([long], [base])).toMatchObject({ real: 2940, hours: 49 });
});
test("ne pas arrondir ensemble les heures de deux UID au même prix", () => {
  expect(report([shifts[0], { ...shifts[1], userId: "b" }], [base]).total).toBe(
    4800,
  );
});
test("conserver les deux diagnostics pour des dates et un tarif invalides", () => {
  const bad = { ...shifts[0], departureDate: shifts[0].arrivalDate };
  expect(report([bad], []).issues.get(bad.id)).toMatch(
    /Dates à vérifier.*Tarif absent/,
  );
});
