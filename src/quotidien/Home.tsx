import { BoardLoading } from "./Loading";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PresenceBar } from "./PresenceBar";
import { Rates } from "./Rates";
import { Accounts } from "./Accounts";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Guard, hoursText } from "./Guard";
import { day, month, shift, minutes, duration, label } from "./calendar";
import type { IAuth } from "../interfaces/IAuth";
import { Data, load } from "./data";
import {
  selectOwner,
  report,
  elapsed,
  directoryFor,
  displayName,
} from "./report";
import { Bill } from "./Bill";
export function Home({ user }: { user: IAuth }) {
  const [data, set] = useState<Data>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  function refresh() {
    set(undefined);
    fail(false);
    retry((n) => n + 1);
  }
  useEffect(() => {
    let current = true;
    load(user).then(
      (s) => {
        if (current) set(s);
      },
      () => {
        if (current) fail(true);
      },
    );
    return () => {
      current = false;
    };
  }, [user, attempt]);
  if (failed)
    return (
      <p role="alert">
        Lecture impossible{" "}
        <Button variant="ghost" onClick={refresh}>
          Réessayer
        </Button>
      </p>
    );
  if (!data) return <BoardLoading admin={user.isAdmin} />;
  return <Board user={user} data={data} update={set} refresh={refresh} />;
}
function Board({
  user,
  data,
  update,
  refresh,
}: {
  user: IAuth;
  data: Data;
  update: (d: Data) => void;
  refresh: () => void;
}) {
  const { sessions, users, rates } = data;
  const admin = user.isAdmin;
  const [notice, tell] = useState("");
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const period: string =
    state?.account === user.uid ? state.period || month() : month();
  const [version, bump] = useState(0);
  const directory = directoryFor(
    users.filter((u) => u.isActive || sessions.some((s) => s.userId === u.uid)),
    sessions,
  );
  const people = Array.from(directory.values()).sort(
    (a, b) =>
      (a.name || a.email).localeCompare(b.name || b.email, "fr") ||
      a.uid.localeCompare(b.uid),
  );
  const storage = "selection:" + user.uid;
  const [chosen, choose] = useState(
    () =>
      selectOwner(
        people,
        sessions,
        period,
        sessionStorage.getItem(storage) || "",
      )?.uid,
  );
  const entry = sessions.find(
    (s) =>
      pathname === "/babysitting/edit/" + s.id &&
      (admin || s.userId === user.uid),
  );
  const selectedId =
    entry?.userId ||
    (pathname === "/babysitting/add" && state?.account === user.uid
      ? state?.owner
      : undefined) ||
    chosen;
  const owner = admin ? directory.get(selectedId || "") : user;
  const context = { account: user.uid, period, owner: owner?.uid, from: true };
  function change(value: string, uid = owner?.uid) {
    if (admin && uid) {
      choose(uid);
      sessionStorage.setItem(storage, uid);
    }
    tell("");
    navigate("/", {
      replace: true,
      state: { account: user.uid, period: value },
    });
  }
  if (admin && pathname === "/admin/tarifs")
    return <Rates data={data} refresh={refresh} />;
  if (
    admin &&
    ["/admin/utilisateurs", "/admin/statistiques"].includes(pathname)
  )
    return (
      <Accounts
        key={pathname}
        data={data}
        me={user.uid}
        stats={pathname.endsWith("statistiques")}
        refresh={refresh}
      />
    );
  if (!owner)
    return (
      <p>
        Aucune personne disponible{" "}
        <Link to="/admin/utilisateurs">Utilisateurs</Link>
      </p>
    );
  const history = sessions
    .filter((s) => s.userId === owner.uid)
    .sort((a, b) => +b.arrivalDate - +a.arrivalDate);
  const rows = history.filter((s) => day(s.arrivalDate).startsWith(period));
  const undated = history.filter((s) => !day(s.arrivalDate));
  const direct = pathname !== "/";
  if (
    direct &&
    !entry &&
    admin &&
    !users.some((u) => u.uid === owner.uid && u.email === owner.email)
  )
    return (
      <p role="alert">
        Profil à vérifier. <Link to="/">Retour au bilan</Link>
      </p>
    );
  if (direct && !entry && pathname !== "/babysitting/add")
    return <Link to="/">Retour à la liste</Link>;
  const form = (
    <Guard
      key={pathname + version}
      user={user}
      owner={owner}
      identity={admin ? displayName(owner, people) || owner.uid : owner.email}
      history={history}
      entry={entry}
      initial={admin && period !== month() ? period + "-01" : day()}
      cancel={
        direct ? () => (state?.from ? navigate(-1) : navigate("/")) : undefined
      }
      done={(s, deleted) => {
        const rest = sessions.filter((x) => x.id !== s.id);
        update({ ...data, sessions: deleted ? rest : [...rest, s] });
        change(day(s.arrivalDate).slice(0, 7) || period);
        tell(
          deleted
            ? "Garde supprimée"
            : "Garde enregistrée · " +
                duration(minutes(s.arrivalDate, s.departureDate)),
        );
        bump(version + 1);
      }}
    />
  );
  if (direct) return form;
  const bill = report(rows, rates);
  return (
    <>
      <h1>{admin ? "Bilan Pajemploi" : "Mes gardes"}</h1>
      {admin && "Garde d’enfants à domicile"}
      <p role="status">{notice}</p>
      <div className={admin ? "" : "columns"}>
        {!admin && form}
        <section className="panel">
          <div className="period">
            <Button
              variant="ghost"
              aria-label="Mois précédent"
              onClick={() => change(shift(period, -1))}
            >
              <ChevronLeft />
            </Button>
            <strong>{label(period)}</strong>
            <Button
              variant="ghost"
              aria-label="Mois suivant"
              onClick={() => change(shift(period, 1))}
            >
              <ChevronRight />
            </Button>
            {admin && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => change(shift(month(), -1))}
                >
                  Mois dernier
                </Button>
                <label>
                  Personne
                  <select
                    value={owner.uid}
                    onChange={(e) => change(period, e.target.value)}
                  >
                    {people.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {displayName(p, people) || p.uid}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          {admin && (
            <Bill
              key={JSON.stringify([owner.uid, period, rows, rates])}
              bill={bill}
              identity={displayName(owner, people)}
              title={label(period)}
              count={rows.length}
            />
          )}
          <div className="session-heading">
            <h2>
              {rows.length} garde{rows.length !== 1 ? "s" : ""} ·{" "}
              {duration(bill.real)}
            </h2>
            {admin && owner.email && users.some((u) => u.uid === owner.uid) && (
              <Link to="/babysitting/add" state={context}>
                Ajouter
              </Link>
            )}
          </div>
          {!rows.length && "Aucune garde ce mois-ci"}
          {rows.map((s) => (
            <Link
              className="session"
              key={s.id}
              to={"/babysitting/edit/" + s.id}
              state={context}
            >
              <span>
                {label(day(s.arrivalDate))}
                <small>{hoursText(s)}</small>
                {(admin ? bill.issues.has(s.id) : elapsed(s).invalid) && (
                  <strong className="block text-sm text-destructive">
                    {admin ? bill.issues.get(s.id) : "Dates à vérifier"}
                  </strong>
                )}
              </span>
              <b>
                {duration(elapsed(s).value)} <ChevronRight />
              </b>
              {!elapsed(s).invalid && (
                <PresenceBar
                  start={s.arrivalDate}
                  end={s.departureDate}
                  uid={owner.uid}
                />
              )}
            </Link>
          ))}
          {!!undated.length && (
            <aside>
              <h2>Dates à vérifier hors période</h2>
              {undated.map((s) => (
                <Link
                  className="session"
                  key={s.id}
                  to={"/babysitting/edit/" + s.id}
                  state={context}
                >
                  Corriger · départ {label(day(s.departureDate))}
                </Link>
              ))}
            </aside>
          )}
        </section>
      </div>
    </>
  );
}
