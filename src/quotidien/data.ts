import { get, ref } from "firebase/database";
import { firebaseDatabase } from "../utils/firebase";
import { getAllAuthorizedUsers } from "../services/AuthorizedUsersService";
import { fetchBabySittingsFromFireBase } from "../services/BabySittingService";
import type { IAuth } from "../interfaces/IAuth";
import type { Rate } from "./report";
import { day } from "./calendar";
export const prices = () => ref(firebaseDatabase, "PriceTimeInterval/");
function civil(d: unknown) {
  const value =
    typeof d === "number" ? day(new Date(d)) : String(d).slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(value) || day(new Date(value)) !== value)
    throw Error("Date tarifaire invalide");
  return value;
}
export function decodeRates(raw: Record<string, Rate> | null) {
  return Object.entries(raw || {}).map(([id, r]) => {
    const begin = civil(r.begin),
      end = r.end == null ? undefined : civil(r.end);
    if (!Number.isFinite(r.price) || r.price <= 0 || (end && end < begin))
      throw Error("Tarif invalide");
    return { ...r, id, begin, end };
  });
}
export async function load(user: IAuth) {
  const [sessions, users, rates] = await Promise.all([
    fetchBabySittingsFromFireBase(user),
    user.isAdmin ? getAllAuthorizedUsers() : [],
    user.isAdmin ? get(prices()).then((s) => decodeRates(s.val())) : [],
  ]);
  return { sessions, users, rates };
}
export type Data = Awaited<ReturnType<typeof load>>;
