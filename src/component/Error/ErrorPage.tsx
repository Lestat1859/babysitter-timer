import { AccountPage } from "@/components/AccountPage";
import { Button } from "@/components/ui/button";
import { useContext } from "react";
import { Link } from "react-router-dom";
import AuthContext from "../../context/auth-context";

export default function ErrorPage() {
  const connected = useContext(AuthContext).uid !== "null";
  return (
    <AccountPage title="Page introuvable">
      <Button asChild>
        <Link to={connected ? "/" : "/login"} replace>
          {connected ? "Retour à l’accueil" : "Retour à la connexion"}
        </Link>
      </Button>
    </AccountPage>
  );
}
