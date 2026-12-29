import { ManagementTable } from "@/components/ManagementTable";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { Data, writeRate } from "./data";
import { covers, conflict, Rate, directoryFor, displayName } from "./report";
import { day } from "./calendar";
import { Editor } from "./Editor";
import { euro } from "./Bill";
const date = (d: string) => d.split("-").reverse().join("/");
const period = (r: Rate) =>
  "Du " +
  date(r.begin) +
  (r.end ? " au " + date(r.end) + " inclus" : " sans fin");
export function Rates({ data, refresh }: { data: Data; refresh: () => void }) {
  const [params, change] = useSearchParams();
  const active = !params.has("historique");
  const scope = params.get("scope") ?? "*";
  const [editing, edit] = useState<Rate | "new">();
  const people = Array.from(directoryFor(data.users, data.sessions).values());
  const identities = new Map(
    people.map((p) => [p.uid, displayName(p, people) || p.uid]),
  );
  for (const r of data.rates)
    if (r.userId && !identities.has(r.userId))
      identities.set(r.userId, r.userId);
  const options = (
    <>
      <option value="">Tarif par défaut</option>
      {Array.from(identities, ([id, email]) => (
        <option key={id} value={id}>
          {email}
        </option>
      ))}
    </>
  );
  const today = day();
  const visible = data.rates
    .filter(
      (r) =>
        (scope === "*" || scope === (r.userId || "")) &&
        (!active || covers(r, today)),
    )
    .sort((a, b) => b.begin.localeCompare(a.begin));
  const description = (r: Rate) =>
    (r.userId ? identities.get(r.userId) : "Tarif par défaut") +
    " · " +
    period(r) +
    " · " +
    euro(Math.round(r.price * 100)) +
    "/h";
  return (
    <>
      <h1>Tarifs horaires</h1>
      <div className="filters">
        <label>
          Périmètre
          <select
            value={scope}
            onChange={(e) => {
              params.set("scope", e.target.value);
              change(params);
            }}
          >
            <option value="*">Tous les tarifs</option>
            {options}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={active}
            onChange={() => {
              if (active) params.set("historique", "1");
              else params.delete("historique");
              change(params);
            }}
          />
          En cours uniquement
        </label>
        <Button className="primary" onClick={() => edit("new")}>
          Nouveau tarif
        </Button>
      </div>
      <section className="panel">
        {!visible.length && "Aucun tarif"}
        <ManagementTable
          headers={["Périmètre", "Période", "Prix", "Statut"]}
          rows={visible.map((r) => ({
            id: r.id,
            name: r.userId
              ? identities.get(r.userId) || r.userId
              : "Tarif par défaut",
            details: [period(r), euro(Math.round(r.price * 100)) + "/h"],
            status: covers(r, today)
              ? "En cours"
              : r.begin > today
                ? "À venir"
                : "Terminé",
            edit: () => edit(r),
          }))}
        />{" "}
      </section>
      {editing && (
        <RateEditor
          rate={editing === "new" ? undefined : editing}
          scope={scope === "*" ? "" : scope}
          data={data}
          options={options}
          close={() => edit(undefined)}
          after={refresh}
          description={description}
        />
      )}
    </>
  );
}
function RateEditor({
  rate: r,
  scope,
  data,
  options,
  close,
  after,
  description,
}: {
  rate?: Rate;
  scope: string;
  data: Data;
  options: React.ReactNode;
  close: () => void;
  after: () => void;
  description: (r: Rate) => string;
}) {
  const [uid, setUid] = useState(r ? r.userId || "" : scope);
  const [price, setPrice] = useState(r ? String(r.price) : "");
  const [begin, setBegin] = useState(r?.begin || day());
  const [end, setEnd] = useState(r?.end || "");
  return (
    <Editor
      title={r ? "Modifier le tarif" : "Nouveau tarif"}
      close={close}
      after={after}
      save={async () => {
        const amount = Number(price.replace(",", "."));
        if (
          !/^\d+([.,]\d{1,2})?$/.test(price) ||
          amount <= 0 ||
          !Number.isSafeInteger(Math.round(amount * 100))
        )
          throw Error("Prix positif à deux décimales maximum.");
        if (end && end < begin) throw Error("Fin antérieure au début.");
        const next = {
          id: r?.id || crypto.randomUUID(),
          begin,
          price: amount,
          ...(end ? { end } : {}),
          ...(uid ? { userId: uid } : {}),
        };
        const overlap = conflict(data.rates, next);
        if (overlap) throw Error("Conflit · " + period(overlap));
        if (
          data.sessions.some((s) =>
            [r, next].some(
              (t) =>
                t &&
                (!t.userId || t.userId === s.userId) &&
                covers(t, day(s.arrivalDate)),
            ),
          ) &&
          !confirm(
            "Des gardes sont concernées. Recalculer les bilans avec ce tarif ?",
          )
        )
          return false;
        await writeRate(r, next);
        return true;
      }}
      removeMessage={
        r
          ? "Supprimer " +
            description(r) +
            " ? Les bilans existants seront recalculés."
          : ""
      }
      remove={
        r
          ? async () => {
              await writeRate(r);
              return true;
            }
          : undefined
      }
    >
      {r && description(r)}
      <label>
        Périmètre
        <select value={uid} onChange={(e) => setUid(e.target.value)}>
          {options}
        </select>
      </label>
      <label>
        Prix en €/h
        <Input
          required
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </label>
      <label>
        Début
        <Input
          required
          type="date"
          value={begin}
          onChange={(e) => setBegin(e.target.value)}
        />
      </label>
      <label>
        Fin incluse (facultative)
        <Input
          type="date"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
    </Editor>
  );
}
