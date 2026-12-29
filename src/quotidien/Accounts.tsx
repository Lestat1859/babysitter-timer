import { ManagementTable } from "@/components/ManagementTable";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { IAuthorizedUser as Profile } from "../interfaces/IAuthorizedUser";
import {
  createAuthorizedUser,
  updateAuthorizedUser,
  approvePendingUser,
  deleteAuthorizedUser,
} from "../services/AuthorizedUsersService";
import { Data } from "./data";
import { Editor } from "./Editor";
const filters: Record<string, (u: Profile) => boolean> = {
  "Comptes actifs": (u) => u.isActive,
  Administrateurs: (u) => u.role === "admin",
  Désactivés: (u) => !u.isActive && !u.pending,
  "En attente": (u) => !u.isActive && !!u.pending,
};
const roleName = (role: string) =>
  role === "admin" ? "Administrateur" : "Utilisateur";
export function Accounts({
  data,
  me,
  stats,
  refresh,
}: {
  data: Data;
  me: string;
  stats: boolean;
  refresh: () => void;
}) {
  const [params, change] = useSearchParams();
  const search = params.get("q") || "";
  const filter = stats ? "En attente" : params.get("filter") || "";
  const [editing, edit] = useState<Profile | "new">();

  const users = data.users
    .filter(
      (u) =>
        (!Object.hasOwn(filters, filter) || filters[filter](u)) &&
        [u.name, u.email]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(!!b.pending) - Number(!!a.pending) ||
        a.email.localeCompare(b.email),
    );
  return (
    <>
      <h1>{stats ? "Statistiques" : "Utilisateurs"}</h1>
      {stats ? (
        <>
          <div className="counts">
            {Object.entries(filters).map(([name, test]) => (
              <Link
                className="panel"
                key={name}
                to={"/admin/utilisateurs?filter=" + encodeURIComponent(name)}
              >
                {name} <b>{data.users.filter(test).length}</b>
              </Link>
            ))}
          </div>
          <h2>Demandes d’accès</h2>
        </>
      ) : (
        <div className="filters">
          <label>
            Recherche
            <Input
              value={search}
              onChange={(e) =>
                change({ filter, q: e.target.value }, { replace: true })
              }
            />
          </label>
          <label>
            Filtre
            <select
              value={filter}
              onChange={(e) =>
                change({ q: search, filter: e.target.value }, { replace: true })
              }
            >
              <option value="">Tous les comptes</option>
              {Object.keys(filters).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <Button variant="ghost" onClick={() => change({})}>
            Réinitialiser
          </Button>
          <Button className="primary" onClick={() => edit("new")}>
            Ajouter un compte
          </Button>
        </div>
      )}

      <section className="panel">
        {!users.length &&
          (stats ? "Aucune demande en attente" : "Aucun résultat")}
        <ManagementTable
          headers={["Compte", "Rôle", "Statut"]}
          rows={users.map((u) => ({
            id: u.uid,
            name: [u.name, u.email].filter(Boolean).join(" · "),
            details: [roleName(u.role)],
            status: u.isActive
              ? "Actif"
              : u.pending
                ? "En attente"
                : "Désactivé",
            disabled: u.uid === me,
            edit: () => edit(u),
          }))}
        />{" "}
      </section>
      {stats && <Link to="/">Retour au bilan</Link>}
      {editing && (
        <ProfileEditor
          profile={editing === "new" ? undefined : editing}
          data={data}
          me={me}
          close={() => edit(undefined)}
          after={refresh}
        />
      )}
    </>
  );
}
function ProfileEditor({
  profile: p,
  data,
  me,
  close,
  after,
}: {
  profile?: Profile;
  data: Data;
  me: string;
  close: () => void;
  after: () => void;
}) {
  const [uid, setUid] = useState(p?.uid || "");
  const [email, setEmail] = useState(p?.email || "");
  const [role, setRole] = useState(p?.role || "user");
  const [active, setActive] = useState(p?.isActive ?? true);
  if (p?.pending)
    return (
      <Editor
        title="Demande d’accès"
        action="Accorder l’accès"
        close={close}
        after={after}
        save={async () => {
          if (!(await approvePendingUser(p.uid))) {
            alert("Cette demande n’est plus en attente.");
          }
          return true;
        }}
      >
        {p.email} · {roleName(p.role)}
      </Editor>
    );
  const removable =
    p &&
    p.uid !== me &&
    !data.sessions.some((s) => s.userId === uid) &&
    !data.rates.some((r) => r.userId === uid);
  return (
    <Editor
      title={p ? "Modifier le compte" : "Ajouter un compte"}
      close={close}
      after={after}
      save={async () => {
        if (!p) {
          if (!uid.trim() || !email.trim())
            throw Error("UID et e-mail obligatoires");
          if (data.users.some((u) => u.uid === uid.trim()))
            throw Error("UID déjà associé");
          await createAuthorizedUser({
            uid: uid.trim(),
            email: email.trim(),
            role,
            isActive: active,
            createdBy: me,
          });
        } else {
          if (
            p.isActive &&
            !active &&
            !confirm("Désactiver " + email + " en conservant les gardes ?")
          )
            return false;
          await updateAuthorizedUser(uid, { role, isActive: active });
        }
        return true;
      }}
      removeMessage={
        "Supprimer uniquement le profil d’accès de " + email + " ?"
      }
      remove={
        removable
          ? async () => {
              await deleteAuthorizedUser(uid);
              return true;
            }
          : undefined
      }
    >
      {!p && (
        <p>
          Le titulaire doit s’être connecté une fois à cette application.
          Vérifiez l’UID et l’adresse dans Firebase Authentication.
        </p>
      )}
      <label>
        UID Firebase existant
        <Input
          required
          readOnly={!!p}
          value={uid}
          onChange={(e) => setUid(e.target.value)}
        />
      </label>
      <label>
        E-mail
        <Input
          type="email"
          required
          readOnly={!!p}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        Rôle
        <select
          value={role}
          onChange={(e) =>
            setRole(e.target.value === "admin" ? "admin" : "user")
          }
        >
          <option value="user">Utilisateur</option>
          <option value="admin">Administrateur</option>
        </select>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
        />
        Actif
      </label>
      {p &&
        !removable &&
        "Historique associé. Vous pouvez désactiver le compte."}
    </Editor>
  );
}
