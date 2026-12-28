import { day, minutes } from "./calendar";
import type { IBabySitting as Session } from "../interfaces/IBabySitting";
export type Owner = { uid: string; email: string; name?: string };
export function directoryFor(users: Owner[], sessions: Session[]) {
  const directory = new Map<string, Owner>();
  for (const s of [...sessions].sort(
    (a, b) => +a.arrivalDate - +b.arrivalDate,
  )) {
    if (s.userId && (s.userEmail || !directory.has(s.userId)))
      directory.set(s.userId, { uid: s.userId, email: s.userEmail || "" });
  }
  for (const u of users) directory.set(u.uid, u);
  return directory;
}
export function displayName(owner: Owner, people: Owner[]) {
  const same = people.filter((p) => p.email === owner.email);
  const name = owner.name ? owner.name + " · " + owner.email : owner.email;
  return name && same.length > 1
    ? name + " · compte " + (same.findIndex((p) => p.uid === owner.uid) + 1)
    : name;
}
export type Rate = {
  id: string;
  userId?: string;
  begin: string;
  end?: string;
  price: number;
};
export const covers = (rate: Rate, date: string) =>
  rate.begin <= date && (!rate.end || rate.end >= date);
export function selectOwner(
  people: Owner[],
  sessions: Session[],
  period: string,
  saved?: string,
) {
  return (
    people.find((p) => p.uid === saved) ??
    people.find((p) =>
      sessions.some(
        (s) => s.userId === p.uid && day(s.arrivalDate).startsWith(period),
      ),
    ) ??
    people[0]
  );
}
export function elapsed(s: Session) {
  const m = minutes(s.arrivalDate, s.departureDate);
  if (!(m > 0)) return { value: 0, invalid: true };
  if (!s.duration.days && !s.duration.months && !s.duration.years)
    return { value: m, invalid: false };
  return {
    value: (s.duration.hours || 0) * 60 + (s.duration.minutes || 0),
    invalid: true,
  };
}
export function report(rows: Session[], rates: Rate[]) {
  const groups = new Map<string, { price: number; minutes: number }>();
  const issues = new Map<string, string>();
  let real = 0;
  for (const s of rows) {
    const { value, invalid } = elapsed(s);
    real += value;
    const matches = rates.filter((r) => covers(r, day(s.arrivalDate)));
    const personal = matches.filter((r) => r.userId === s.userId);
    const applied = personal.length
      ? personal
      : matches.filter((r) => !r.userId);
    if (invalid) issues.set(s.id, "Dates à vérifier");
    if (applied.length !== 1) {
      issues.set(
        s.id,
        (invalid ? "Dates à vérifier · " : "") +
          (applied.length ? "Tarif ambigu" : "Tarif absent"),
      );
      continue;
    }
    const cents = Math.round(applied[0].price * 100);
    const key = JSON.stringify([s.userId, cents]);
    groups.set(key, {
      price: cents,
      minutes: (groups.get(key)?.minutes || 0) + value,
    });
  }
  const lines = Array.from(groups.values(), ({ price, minutes: m }) => ({
    price,
    hours: Math.ceil(m / 60),
  }));
  return {
    real,
    issues,
    lines,
    hours: lines.reduce((n, l) => n + l.hours, 0),
    total: lines.reduce((n, l) => n + l.hours * l.price, 0),
  };
}
export function conflict(rates: Rate[], candidate: Rate) {
  return rates.find(
    (r) =>
      r.id !== candidate.id &&
      (r.userId || "") === (candidate.userId || "") &&
      (!candidate.end || candidate.end >= r.begin) &&
      (!r.end || r.end >= candidate.begin),
  );
}
