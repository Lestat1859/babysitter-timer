import { runTransaction, serverTimestamp } from "firebase/database";

/** @param {import('firebase/database').DatabaseReference} reference */
export async function approvePendingProfile(reference) {
  const result = await runTransaction(
    reference,
    (current) => {
      // Un cache vide peut fournir null avant la première lecture du serveur.
      // Conserver null force la comparaison côté serveur sans créer de profil.
      if (current === null) return null;
      if (
        current.pending !== true ||
        current.isActive !== false ||
        current.role !== "user"
      ) {
        return undefined;
      }
      return {
        ...current,
        pending: false,
        isActive: true,
        updatedAt: serverTimestamp(),
      };
    },
    { applyLocally: false },
  );
  return result.committed && result.snapshot.exists();
}
