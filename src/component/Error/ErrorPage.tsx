import { useContext } from "react";
import { Button, Container } from "@mui/material";
import { Link } from "react-router-dom";
import AuthContext from "../../context/auth-context";

export default function ErrorPage() {
    const connected = useContext(AuthContext).uid !== "null";
    return <Container maxWidth="sm">
        <h1>Page introuvable</h1>
        <Button component={Link} to={connected ? "/" : "/login"} replace variant="contained">
            {connected ? "Retour à l’accueil" : "Retour à la connexion"}
        </Button>
    </Container>;
}
