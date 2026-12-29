import { AccountPage } from "@/components/AccountPage";
import { Button } from "@/components/ui/button";
import { firebaseAuth } from "../../utils/firebase";
export default function PendingApproval() {
  return (
    <AccountPage title="Validation en cours">
      <p>
        Votre inscription est enregistrée. Un administrateur doit valider votre
        accès avant votre prochaine connexion.
      </p>
      <Button
        onClick={async () => {
          await firebaseAuth.signOut();
        }}
      >
        Se déconnecter
      </Button>
    </AccountPage>
  );
}
