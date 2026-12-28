const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
initializeApp();
const admin = (p) => p?.isActive === true && p.role === "admin";
const validId = (id) =>
  typeof id === "string" &&
  id.length > 0 &&
  id.length <= 128 &&
  !/[.#$\/\[\]\x00-\x1f\x7f]/.test(id) &&
  !Object.hasOwn(Object.prototype, id);
exports.associateProfile = onCall(
  { region: "europe-west1" },
  async ({ auth, data }) => {
    const caller = auth?.uid;
    const { uid, email, role, isActive } = data || {};
    if (!validId(caller))
      throw new HttpsError("unauthenticated", "Connexion requise.");
    const access = getDatabase().ref("access");
    if (!admin((await access.child(caller).get()).val()))
      throw new HttpsError("permission-denied", "Administration requise.");
    if (
      !validId(uid) ||
      uid === caller ||
      typeof email !== "string" ||
      !["admin", "user"].includes(role) ||
      typeof isActive !== "boolean"
    )
      throw new HttpsError("invalid-argument", "Profil invalide.");
    const account = await getAuth()
      .getUser(uid)
      .catch((error) => {
        if (error.code === "auth/user-not-found") return null;
        throw error;
      });
    if (
      !account?.email ||
      account.email.toLowerCase() !== email.trim().toLowerCase()
    )
      throw new HttpsError(
        "failed-precondition",
        "Aucun compte Firebase ne correspond à cet UID et cet e-mail.",
      );
    const now = Date.now();
    const result = await access.transaction((current) => {
      if (current === null) return null;
      if (!admin(current[caller]) || Object.hasOwn(current, uid))
        return undefined;
      return {
        ...current,
        [uid]: {
          email: account.email,
          role,
          isActive,
          createdBy: caller,
          createdAt: now,
          updatedAt: now,
        },
      };
    });
    if (!result.committed || !result.snapshot.child(uid).exists())
      throw new HttpsError("aborted", "UID déjà associé ou droits modifiés.");
    return { uid };
  },
);

// Les références sont réparties entre trois branches. La suppression, rare,
// doit être atomique même si un autre administrateur écrit en parallèle.
exports.removeProfile = onCall(
  { region: "europe-west1" },
  async ({ auth, data }) => {
    const caller = auth?.uid;
    const uid = data?.uid;
    const root = getDatabase().ref();
    if (
      !validId(caller) ||
      !admin((await root.child("access").child(caller).get()).val())
    )
      throw new HttpsError("permission-denied", "Administration requise.");
    if (!validId(uid) || uid === caller)
      throw new HttpsError("invalid-argument", "Profil invalide.");
    const linked = (branch) =>
      Object.values(branch || {}).some((record) => record?.userId === uid);
    const result = await root.transaction((current) => {
      if (current === null) return null;
      if (
        !admin(current.access?.[caller]) ||
        !current.access[uid] ||
        linked(current.sessions) ||
        linked(current.PriceTimeInterval)
      )
        return undefined;
      delete current.access[uid];
      return current;
    });
    if (!result.committed || !result.snapshot.exists())
      throw new HttpsError(
        "failed-precondition",
        "Profil modifié ou historique associé. Actualisez la liste.",
      );
    return { uid };
  },
);
