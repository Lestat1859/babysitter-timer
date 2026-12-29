import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/DeleteButton";
import { useBlocker, useBeforeUnload } from "react-router-dom";
import { useState, useRef } from "react";
import {
  day,
  time,
  minutes,
  shift,
  label,
  duration,
  instant,
} from "./calendar";
import type { IBabySitting as Session } from "../interfaces/IBabySitting";
import type { IAuth } from "../interfaces/IAuth";
import {
  updateBabySittingToFireBase,
  deleteBabySittingToFireBase,
} from "../services/BabySittingService";

import type { Owner } from "./report";
export function hoursText(s: Session) {
  const start = day(s.arrivalDate),
    end = day(s.departureDate);
  const diff = (Date.parse(end) - Date.parse(start)) / 86400000;
  return (
    time(s.arrivalDate) +
    " – " +
    time(s.departureDate) +
    (diff > 0 ? " +" + diff + " j" : "")
  );
}
export function Guard({
  user,
  owner,
  identity,
  entry,
  initial,
  history,
  cancel,
  done,
}: {
  user: IAuth;
  owner: Owner;
  identity: string;
  entry?: Session;
  initial: string;
  history: Session[];
  cancel?: () => void;
  done: (s: Session, deleted: boolean) => void;
}) {
  const [date, setDate] = useState(entry ? day(entry.arrivalDate) : initial);
  const [start, setStart] = useState(entry ? time(entry.arrivalDate) : "");
  const [end, setEnd] = useState(entry ? time(entry.departureDate) : "");
  const last = entry ? day(entry.departureDate) : date;
  const [mode, setMode] = useState(
    last === date ? "same" : last === shift(date, 1) ? "next" : "full",
  );
  const next = mode === "next",
    full = mode === "full";
  function setNextDay(enabled: boolean) {
    setMode(enabled ? "next" : "same");
  }
  const [other, setOtherDay] = useState(last);
  const [error, setError] = useState("");
  const [dirty, mark] = useState(false);
  const [busy, lock] = useState(false);
  const committed = useRef(false);
  useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname &&
      !committed.current &&
      (busy || (dirty && !confirm("Abandonner la saisie ?"))),
  );
  useBeforeUnload((e) => {
    if (
      dirty &&
      !committed.current &&
      document.querySelector("[data-dirty=true]")
    ) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  const endDay = full ? other : next ? shift(date, 1) : date;
  function resolve(d: string, t: string, old?: Date) {
    return old && day(old) === d && time(old) === t ? old : instant(d, t);
  }
  const arrivalDate = resolve(date, start, entry?.arrivalDate),
    departureDate = resolve(endDay, end, entry?.departureDate);
  const total = minutes(arrivalDate, departureDate);
  const previous = history.find(
    (s) =>
      minutes(s.arrivalDate, s.departureDate) > 0 &&
      [day(s.arrivalDate), shift(day(s.arrivalDate), 1)].includes(
        day(s.departureDate),
      ),
  );
  const id = useRef(entry?.id || crypto.randomUUID());
  async function save(remove = false) {
    if (busy) return;
    if (!remove && !(total >= 1))
      return setError(
        "Le départ doit suivre l’arrivée. Pour une garde de nuit, cochez Départ le lendemain. Vérifiez les dates et heures.",
      );
    if (!owner.email || (entry && entry.userId !== owner.uid))
      return setError("Vérifiez le propriétaire.");
    lock(true);
    try {
      if (
        entry &&
        entry.duration.days &&
        total >= 1440 &&
        !remove &&
        !confirm(
          "Confirmer la durée complète de " +
            duration(total) +
            " pour cette ancienne garde ?",
        )
      )
        return;
      const s = {
        id: id.current,
        arrivalDate,
        departureDate,
        duration: { minutes: total },
        userId: owner.uid,
        userEmail: owner.email,
      };
      if (remove) await deleteBabySittingToFireBase(s.id);
      else await updateBabySittingToFireBase(s, user);
      committed.current = true;
      done(remove ? entry! : s, remove);
    } catch {
      setError("Écriture impossible. Réessayez.");
    } finally {
      lock(false);
    }
  }
  return (
    <form
      className="panel"
      data-dirty={dirty}
      onChange={() => {
        mark(true);
        setError("");
      }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h2>{entry ? "Modifier la garde" : "Nouvelle garde"}</h2>
      {user.isAdmin && (
        <strong>
          {identity} · {label(date)}
        </strong>
      )}
      <fieldset disabled={busy}>
        <label>
          Date d’arrivée
          <Input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <small>{label(date)}</small>
        <div className="pair">
          <label>
            Arrivée
            <Input
              type="time"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            Départ
            <Input
              type="time"
              required
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              aria-describedby="guard-error"
            />
          </label>
        </div>
        {!full ? (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={next}
                onChange={(e) => setNextDay(e.target.checked)}
              />
              Départ le lendemain
            </label>
            {next && label(endDay)}
          </>
        ) : (
          <label>
            Date de départ
            <Input
              type="date"
              required
              value={other}
              onChange={(e) => setOtherDay(e.target.value)}
            />
          </label>
        )}
        <Button
          variant="ghost"
          type="button"
          onClick={() => {
            setOtherDay(endDay);
            setMode(
              full ? (endDay === shift(date, 1) ? "next" : "same") : "full",
            );
            mark(true);
          }}
        >
          {full ? "Horaires simples" : "Choisir la date de départ"}
        </Button>
        {!entry && previous && (
          <Button
            variant="ghost"
            type="button"
            className="soft"
            onClick={() => {
              mark(true);
              setError("");
              setStart(time(previous.arrivalDate));
              setEnd(time(previous.departureDate));

              setNextDay(
                day(previous.arrivalDate) !== day(previous.departureDate),
              );
            }}
          >
            Reprendre {time(previous.arrivalDate)} –{" "}
            {time(previous.departureDate)}
          </Button>
        )}
        <p className="duration" aria-live="polite">
          Durée <b>{total >= 1 ? duration(total) : "—"}</b>
        </p>
        {error && (
          <p id="guard-error" role="alert">
            {error}
          </p>
        )}
        <Button className="primary">
          {busy
            ? "Enregistrement…"
            : entry
              ? "Enregistrer les modifications"
              : "Enregistrer la garde"}
        </Button>
        {cancel && (
          <Button variant="ghost" type="button" onClick={cancel}>
            Annuler
          </Button>
        )}
        {entry && (
          <DeleteButton
            label="Supprimer cette garde"
            message={
              "Supprimer cette garde de " +
              identity +
              " · " +
              label(day(entry.arrivalDate)) +
              " · " +
              hoursText(entry) +
              " ?"
            }
            onDelete={() => save(true)}
          />
        )}
      </fieldset>
    </form>
  );
}
