import { day, time } from "./calendar";

const minutesPerDay = 24 * 60;

export function percentOfDay(minutes: number) {
  return (minutes / minutesPerDay) * 100 + "%";
}

function minute(date: Date) {
  const [hours, minutes] = time(date).split(":").map(Number);
  return hours * 60 + minutes;
}

export function presence(start: Date, end: Date, now: Date) {
  const active = start <= now && now < end;
  const until = active ? now : end;
  const overnight = day(start) !== day(until);
  const from = minute(start);
  const to = minute(until);
  const segments = overnight ? [[from, minutesPerDay]] : [];

  // À Paris, 02:00–02:59 apparaît deux fois au retour à l’heure d’hiver.
  const secondTwo = 2 * 60;
  const hourStart = new Date(until);
  hourStart.setUTCMinutes(0, 0, 0);
  const repeatedHour =
    to >= secondTwo &&
    to < secondTwo + 60 &&
    minute(new Date(+until - 3600000)) === to &&
    start < hourStart;

  if (repeatedHour) {
    segments.push([overnight ? 0 : from, secondTwo + 60], [secondTwo, to]);
  } else if (!overnight || to > 0) {
    segments.push([overnight ? 0 : from, to]);
  }
  return { active, segments, repeatedHour };
}
