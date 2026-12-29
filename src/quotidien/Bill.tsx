import { Copy as CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Link } from "react-router-dom";
import { duration } from "./calendar";
import type { report } from "./report";
export const euro = (cents: number) =>
  (cents / 100).toLocaleString("fr-FR", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }) + " €";
function Copy({ text }: { text: string }) {
  const [status, set] = useState("");
  return (
    <>
      <Button
        variant="ghost"
        className="primary copy"
        disabled={!text || status === "busy"}
        onClick={async () => {
          set("busy");
          try {
            await navigator.clipboard.writeText(text);
            set("ok");
          } catch {
            set("manual");
          }
        }}
      >
        <CopyIcon aria-hidden /> Copier le bilan
      </Button>
      <span role="status">{status === "ok" ? "Bilan copié" : ""}</span>
      {status === "manual" && (
        <label>
          Copiez ce relevé
          <textarea
            rows={9}
            readOnly
            ref={(el) => {
              el?.focus();
              el?.select();
            }}
            value={text}
          />
        </label>
      )}
    </>
  );
}
export function Bill({
  bill,
  title,
  count,
  identity,
}: {
  bill: ReturnType<typeof report>;
  title: string;
  count: number;
  identity: string;
}) {
  const { real, hours, total, lines, issues } = bill;
  const breakdown = lines.map(
    (l) =>
      l.hours + " h × " + euro(l.price) + "/h = " + euro(l.price * l.hours),
  );
  const warning = "Vérifiez les valeurs à déclarer selon votre contrat.";
  const text = [
    identity + " · " + title,
    "Garde à domicile · " + count + (count === 1 ? " garde" : " gardes"),
    "Temps réel : " + duration(real),
    "Heures facturées : " + hours + " h",
    ...breakdown,
    "Montant calculé : " + euro(total),
    warning,
  ].join("\n");
  return (
    <>
      <Copy
        key={text + issues.size}
        text={count && !issues.size && identity ? text : ""}
      />
      <div className="totals">
        <div>
          Temps réel<b>{duration(real)}</b>
        </div>
        <div>
          Heures facturées<b>{issues.size ? "—" : hours + " h"}</b>
        </div>
        <div>
          Montant calculé<b>{issues.size ? "—" : euro(total)}</b>
        </div>
      </div>
      {issues.size ? (
        <p role="alert">
          Bilan incomplet ·{" "}
          {Array.from(issues.values()).some((i) => i.includes("Tarif")) && (
            <Link to="/admin/tarifs?historique=1">Vérifier les tarifs</Link>
          )}{" "}
          Corrigez les lignes signalées.
        </p>
      ) : (
        breakdown.map((t) => <p key={t}>{t}</p>)
      )}
      <p>{warning}</p>
    </>
  );
}
