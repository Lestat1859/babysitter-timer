import { ReactNode, useEffect, useRef, useState } from "react";
import { useBlocker, useBeforeUnload } from "react-router-dom";
export function Editor({
  title,
  children,
  close,
  save,
  remove,
  action = "Enregistrer",
  after,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  save: () => Promise<boolean>;
  remove?: () => Promise<boolean>;
  action?: string;
  after: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [dirty, mark] = useState(false);
  const [busy, lock] = useState(false);
  const [message, error] = useState("");
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, []);
  useBlocker(() => busy || (dirty && !confirm("Abandonner la saisie ?")));
  useBeforeUnload((e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  function cancel() {
    if (!busy && (!dirty || confirm("Abandonner la saisie ?"))) close();
  }
  async function submit(write: () => Promise<boolean>) {
    if (busy) return;
    lock(true);
    try {
      if (await write()) {
        close();
        after();
      }
    } catch (e) {
      error(e instanceof Error ? e.message : "Échec de l’écriture. Réessayez.");
    } finally {
      lock(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <h2>{title}</h2>
      <form
        onChange={() => mark(true)}
        onSubmit={(e) => {
          e.preventDefault();
          void submit(save);
        }}
      >
        <fieldset disabled={busy}>
          {children}
          {message && <p role="alert">{message}</p>}
          <button className="primary">
            {busy ? "Enregistrement…" : action}
          </button>
          <button type="button" onClick={cancel}>
            Annuler
          </button>
          {remove && (
            <button type="button" onClick={() => submit(remove)}>
              Supprimer {title.includes("tarif") ? "le tarif" : "le profil"}
            </button>
          )}
        </fieldset>
      </form>
    </dialog>
  );
}
