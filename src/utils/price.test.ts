import { expect, it } from "vitest";
import { getPriceFromPriceIntervalsAndDate } from "./price";

it("applique le tarif individuel uniquement à son bénéficiaire, bornes incluses", () => {
  const rates = [
    { begin: new Date(2026, 0, 1), price: 12 },
    {
      begin: new Date(2026, 3, 5),
      end: new Date(2026, 4, 4),
      price: 15,
      userId: "lea",
    },
  ];
  const rate = (date: Date, uid = "lea") =>
    getPriceFromPriceIntervalsAndDate(rates, date.getTime(), uid);
  expect(rate(new Date(2026, 3, 4, 23, 59))).toBe(12);
  expect(rate(new Date(2026, 3, 5))).toBe(15);
  expect(rate(new Date(2026, 4, 4, 23, 59))).toBe(15);
  expect(rate(new Date(2026, 4, 4, 18), "camille")).toBe(12);
  expect(rate(new Date(2026, 4, 5))).toBe(12);
});
