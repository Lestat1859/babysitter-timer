import { expect, test } from "vitest";
import { instant } from "./calendar";
import { presence } from "./presence";

const today = (hour: string) => instant("2026-12-28", hour);
const tomorrow = (hour: string) => instant("2026-12-29", hour);

test("place une garde du soir sur les 1440 minutes de Paris", () => {
  expect(presence(today("18:00"), today("22:30"), tomorrow("10:00"))).toEqual({
    repeatedHour: false,
    active: false,
    segments: [[1080, 1350]],
  });
});

test("sépare les deux journées sans afficher de ligne vide à minuit", () => {
  const night = (end: string) =>
    presence(today("22:30"), tomorrow(end), tomorrow("09:00")).segments;
  expect(night("01:00")).toEqual([
    [1350, 1440],
    [0, 60],
  ]);
  expect(night("00:00")).toEqual([[1350, 1440]]);
});

test("la présence progresse uniquement entre arrivée et départ", () => {
  const at = (now: Date) => presence(today("23:00"), tomorrow("02:00"), now);
  expect(at(today("22:00")).active).toBe(false);
  expect(at(today("23:30"))).toEqual({
    repeatedHour: false,
    active: true,
    segments: [[1380, 1410]],
  });
  expect(at(tomorrow("00:15")).segments).toEqual([
    [1380, 1440],
    [0, 15],
  ]);
  expect(at(tomorrow("02:00")).active).toBe(false);
});

test("distingue les deux passages à 2 h lors du retour à l’heure d’hiver", () => {
  const start = new Date("2026-10-25T02:45+02:00");
  const now = new Date("2026-10-25T02:15+01:00");
  const end = new Date("2026-10-25T04:00+01:00");
  expect(presence(start, end, now).segments).toEqual([
    [165, 180],
    [120, 135],
  ]);
});
