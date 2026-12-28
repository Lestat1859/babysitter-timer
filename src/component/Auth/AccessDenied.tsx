import { Button, Card, Container } from "@mui/material";
import { firebaseAuth } from "../../utils/firebase";

export default function AccessDenied() {
    return <Container maxWidth="sm" sx={{ minHeight: "100dvh", display: "grid", alignItems: "center", py: 3 }}>
        <Card sx={{ textAlign: "center", p: { xs: 2, sm: 4 }, borderRadius: 3, boxShadow: 3 }}>
            <h1>Accès refusé</h1>
            <p>Ce compte ne dispose pas des permissions nécessaires.</p>
            <Button variant="contained" onClick={async () => {
                await firebaseAuth.signOut();
                window.location.replace("/login");
            }}>Changer de compte</Button>
        </Card>
    </Container>;
}
