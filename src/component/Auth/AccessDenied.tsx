import { AccountPage } from "@/components/AccountPage";
import { Button } from "@/components/ui/button";
import { firebaseAuth } from "../../utils/firebase";
export default function AccessDenied() {
  return (
    <AccountPage title="Accès refusé">
      <p>Ce compte ne dispose pas des permissions nécessaires.</p>
      <Button
        onClick={async () => {
          await firebaseAuth.signOut();
          window.location.replace("/login");
        }}
      >
        Changer de compte
      </Button>
    </AccountPage>
  );
}
