import { approvePendingProfile } from "./approvePendingProfile.mjs";
import {
  DataSnapshot,
  get,
  onValue,
  ref,
  serverTimestamp,
  runTransaction,
  update,
} from "firebase/database";
import { getFunctions, httpsCallable } from "firebase/functions";
import { firebaseApp, firebaseDatabase } from "../utils/firebase";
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
  if (!input.pending) {
    const associate = httpsCallable(
      getFunctions(firebaseApp, "europe-west1"),
      "associateProfile",
    );
    await associate(input);
    return;
  }
  const { uid, ...fields } = input;
  const result = await runTransaction(
    profile(uid),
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

export async function deleteAuthorizedUser(uid: string) {
  await httpsCallable(
    getFunctions(firebaseApp, "europe-west1"),
    "removeProfile",
  )({ uid });
}

export async function toggleUserActiveStatus(uid: string, isActive: boolean) {
  await updateAuthorizedUser(uid, { isActive });
}
