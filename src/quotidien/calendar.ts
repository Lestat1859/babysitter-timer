const timeZone = "Europe/Paris";
const civil = new Intl.DateTimeFormat("sv-SE", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export const day = (date = new Date()) =>
  isFinite(+date) ? civil.format(date).slice(0, 10) : "";
export const time = (date: Date) =>
  isFinite(+date) ? civil.format(date).slice(-5) : "";
export function instant(date: string, hour: string) {
  // Essayer les deux décalages de Paris. Au retour à l'heure d'hiver choisir la première occurrence.
  for (const offset of ["+02:00", "+01:00"]) {
    const d = new Date(date + "T" + hour + offset);
    if (date && hour && day(d) === date && time(d) === hour) return d;
  }
  return new Date(NaN);
}
export function shift(date: string, amount: number) {
  if (!date) return "";
  const d = new Date(date.length === 7 ? date + "-01" : date);
  if (date.length === 7) d.setUTCMonth(d.getUTCMonth() + amount);
  else d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, date.length);
}
export const month = () => day().slice(0, 7);
export const label = (value: string) =>
  value
    ? new Date(value.length === 7 ? value + "-01" : value).toLocaleDateString(
        "fr-FR",
        {
          timeZone: "UTC",
          day: value.length === 7 ? undefined : "numeric",
          month: "long",
          year: "numeric",
        },
      )
    : "Dates à vérifier";
export const minutes = (a: Date, b: Date) => Math.floor((+b - +a) / 60000);
export const duration = (m: number) =>
  Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");
