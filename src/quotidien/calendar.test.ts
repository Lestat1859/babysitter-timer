import { test, expect } from "vitest";
import { instant, minutes, day, shift } from "./calendar";
test("durée réelle des nuits à Paris", () => {
  for (const [date, h] of [
    ["2026-03-28", 6],
    ["2026-10-24", 8],
    ["2026-12-31", 7],
  ] as const) {
    const start = instant(date, "22:00");
    expect(day(start)).toBe(date);
    expect(minutes(start, instant(shift(date, 1), "05:00"))).toBe(h * 60);
  }
  expect(+instant("2026-03-29", "02:30")).toBeNaN();
});
