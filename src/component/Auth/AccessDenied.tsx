import { Button, Container } from "@mui/material";
import { firebaseAuth } from "../../utils/firebase";

export default function AccessDenied() {
    return <Container maxWidth="sm">
        <h1>Accès refusé</h1>
        <p>Ce compte ne dispose pas des permissions nécessaires.</p>
        <Button variant="contained" onClick={async () => {
            await firebaseAuth.signOut();
            window.location.replace("/login");
        }}>Changer de compte</Button>
    </Container>;
}
