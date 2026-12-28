import type { IBabySitting } from "../../interfaces/IBabySitting";

export function deletionQuestion({
  arrivalDate,
  departureDate,
  userEmail,
  userId,
}: IBabySitting) {
  const day = (date: Date) =>
    date.toLocaleDateString("fr-FR", { dateStyle: "long" });
  const time = (date: Date) =>
    date.toLocaleTimeString("fr-FR", { timeStyle: "short" });
  const nextDay =
    day(arrivalDate) === day(departureDate) ? "" : " le " + day(departureDate);
  return `Supprimer la garde de ${userEmail || userId || "personne inconnue"} du ${day(arrivalDate)} de ${time(arrivalDate)} à ${time(departureDate)}${nextDay} ?`;
}
