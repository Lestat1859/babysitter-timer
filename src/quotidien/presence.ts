import { day, time } from "./calendar";

function minute(date: Date) {
  const [hours, minutes] = time(date).split(":").map(Number);
  return hours * 60 + minutes;
}

export function presence(start: Date, end: Date, now: Date) {
  const active = start <= now && now < end;
  const until = active ? now : end;
  const overnight = day(start) !== day(until);
  const segments = [[minute(start), overnight ? 1440 : minute(until)]];
  if (overnight && minute(until)) segments.push([0, minute(until)]);
  return { active, segments };
}
