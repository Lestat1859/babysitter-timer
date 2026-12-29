import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DeleteButton } from "@/components/DeleteButton";
import { ReactNode, useState } from "react";
import { useBlocker, useBeforeUnload } from "react-router-dom";
export function Editor({
  title,
  children,
  close,
  save,
  remove,
  removeMessage,
  action = "Enregistrer",
  after,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  save: () => Promise<boolean>;
  removeMessage?: string;
  remove?: () => Promise<boolean>;
  action?: string;
  after: () => void;
}) {
  const [dirty, mark] = useState(false);
  const [busy, lock] = useState(false);
  const [message, error] = useState("");
  const [trigger] = useState(() => document.activeElement);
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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <DialogContent
        className="daily editor"
        aria-describedby={undefined}
        showCloseButton={false}
        onCloseAutoFocus={(e) => {
          if (trigger instanceof HTMLElement && trigger.isConnected) {
            e.preventDefault();
            trigger.focus();
          }
        }}
      >
        <DialogTitle>{title}</DialogTitle>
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
            <Button className="primary">
              {busy ? "Enregistrement…" : action}
            </Button>
            <Button variant="ghost" type="button" onClick={cancel}>
              Annuler
            </Button>
            {remove && removeMessage && (
              <DeleteButton
                label={
                  title.includes("tarif")
                    ? "Supprimer le tarif"
                    : "Supprimer le profil"
                }
                message={removeMessage}
                onDelete={() => submit(remove)}
              />
            )}
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
