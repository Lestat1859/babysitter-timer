import { approvePendingProfile } from "./approvePendingProfile.mjs";
import {
  DataSnapshot,
  get,
  query,
  orderByChild,
  equalTo,
  limitToFirst,
  set,
  onValue,
  ref,
  serverTimestamp,
  runTransaction,
  update,
} from "firebase/database";
import { firebaseDatabase } from "../utils/firebase";
import {
  IAuthorizedUser,
  CreateAuthorizedUserInput,
  UpdateAuthorizedUserInput,
} from "../interfaces/IAuthorizedUser";

function profile(uid: string) {
  if (!uid || /[.#$\/\[\]]/.test(uid)) throw new Error("UID invalide");
  return ref(firebaseDatabase, "access/" + uid);
}

function decode(snapshot: DataSnapshot): IAuthorizedUser | null {
  if (!snapshot.exists()) return null;
  const data = snapshot.val();
  return {
    ...data,
    uid: snapshot.key!,
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
  };
}

export function watchAuthorizedUser(
  uid: string,
  receive: (user: IAuthorizedUser | null) => void,
) {
  return onValue(
    profile(uid),
    (snapshot) => receive(decode(snapshot)),
    () => receive(null),
  );
}

export async function getAllAuthorizedUsers(): Promise<IAuthorizedUser[]> {
  const snapshot = await get(ref(firebaseDatabase, "access"));
  const users: IAuthorizedUser[] = [];
  snapshot.forEach((child) => {
    users.push(decode(child)!);
  });
  return users;
}

export async function createAuthorizedUser(input: CreateAuthorizedUserInput) {
  const { uid, ...fields } = input;
  const target = profile(uid);
  if (!input.pending) {
    const identity = await get(ref(firebaseDatabase, "identities/" + uid));
    if (!identity.exists())
      throw Error(
        "Ce compte doit d’abord se connecter à l’application. Vérifiez aussi l’UID.",
      );
    if (identity.val().toLowerCase() !== input.email.trim().toLowerCase())
      throw Error("L’adresse ne correspond pas à cet UID.");
    fields.email = identity.val();
  }
  const result = await runTransaction(
    target,
    (current) =>
      current === null
        ? {
            ...fields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }
        : undefined,
    { applyLocally: false },
  );
  if (!result.committed) throw Error("UID déjà associé");
}

export function approvePendingUser(uid: string): Promise<boolean> {
  return approvePendingProfile(profile(uid));
}

export async function updateAuthorizedUser(
  uid: string,
  input: UpdateAuthorizedUserInput,
) {
  await update(profile(uid), {
    ...input,
    ...(input.isActive !== undefined ? { pending: false } : {}),
    updatedAt: serverTimestamp(),
  });
}

// Seul le titulaire du jeton Firebase peut enregistrer son adresse.
export function recordIdentity(uid: string, email: string) {
  return set(ref(firebaseDatabase, "identities/" + uid), email);
}

export async function deleteAuthorizedUser(uid: string) {
  const target = profile(uid);
  const links = await Promise.all(
    ["sessions", "PriceTimeInterval"].map((path) =>
      get(
        query(
          ref(firebaseDatabase, path),
          orderByChild("userId"),
          equalTo(uid),
          limitToFirst(1),
        ),
      ),
    ),
  );
  if (links.some((link) => link.exists()))
    throw Error("Historique associé. Désactivez le compte.");
  const result = await runTransaction(
    target,
    (current) => (current?.pending ? undefined : null),
    { applyLocally: false },
  );
  if (!result.committed) throw Error("Profil modifié. Actualisez la liste.");
}

export async function toggleUserActiveStatus(uid: string, isActive: boolean) {
  await updateAuthorizedUser(uid, { isActive });
}
