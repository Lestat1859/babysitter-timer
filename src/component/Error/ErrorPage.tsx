import { useContext } from "react";
import { Button, Card, Container } from "@mui/material";
import { Link } from "react-router-dom";
import AuthContext from "../../context/auth-context";

export default function ErrorPage() {
    const connected = useContext(AuthContext).uid !== "null";
    return <Container maxWidth="sm" sx={{ minHeight: "100dvh", display: "grid", alignItems: "center", py: 3 }}>
        <Card sx={{ textAlign: "center", p: { xs: 2, sm: 4 }, borderRadius: 3, boxShadow: 3 }}>
            <h1>Page introuvable</h1>
            <Button component={Link} to={connected ? "/" : "/login"} replace variant="contained">
                {connected ? "Retour à l’accueil" : "Retour à la connexion"}
            </Button>
        </Card>
    </Container>;
}
