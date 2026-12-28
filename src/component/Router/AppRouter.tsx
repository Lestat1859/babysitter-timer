import {RecoilRoot, useSetRecoilState} from "recoil";
import React, {useEffect, useState} from "react";
import AuthContext from "../../context/auth-context";
import {BrowserRouter, Routes, Route, Navigate, useParams} from "react-router-dom";
import View from "../View/View";
import Babysitting from "../Babysitting/Babysitting";
import AuthContainer from "../Auth/AuthContainer";
import {firebaseAuth} from "../../utils/firebase";
import {defaultAuth} from "../../interfaces/IAuth";
import ErrorPage from "../Error/ErrorPage";
import AccessDenied from "../Auth/AccessDenied";
import PendingApproval from "../Auth/PendingApproval";
import { authState, babysittingState } from "../../recoil/recoil_states";
import { fetchBabySittingsFromFireBase } from "../../services/BabySittingService";
import { watchAuthorizedUser } from "../../services/AuthorizedUsersService";


import { AdminPanel } from "../Admin/AdminPanel";

function EditSession() {
    const { idBabysitting } = useParams();
    return <Babysitting key={idBabysitting} />;
}

function AppRoutes() {
    const connected = React.useContext(AuthContext).uid !== "null";
    return <Routes>
        <Route path="/" element={connected ? <View /> : <AuthContainer />} />
        <Route path="/login" element={connected ? <Navigate to="/" replace /> : <AuthContainer />} />
        {connected && <>
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/babysitting/add" element={<Babysitting />} />
            <Route path="/babysitting/edit/:idBabysitting" element={<EditSession />} />
        </>}
        <Route path="*" element={<ErrorPage />} />
    </Routes>;
}

// Composant interne qui gère la synchronisation avec Recoil
function AuthProvider({ children }: { children: React.ReactNode }) {
    const setAuthState = useSetRecoilState(authState);
    const setBabysittingState = useSetRecoilState(babysittingState);
    const [resolved, setResolved] = useState(false);
    const [loadedFor, setLoadedFor] = useState("");
    const [currentUser, setCurrentUser] = useState(defaultAuth);
    const [accessDenied, setAccessDenied] = useState(false);
    const [pendingApproval, setPendingApproval] = useState(false);

    const sessionKey = JSON.stringify([currentUser.uid, currentUser.email, currentUser.isAdmin]);
    // Synchroniser AuthContext avec Recoil authState
    useEffect(() => {
        setAuthState(currentUser);
    }, [currentUser, setAuthState]);

    // Charger les sessions depuis Firebase une seule fois après authentification
    useEffect(() => {
        let cancelled = false;
        setLoadedFor("");
        setBabysittingState([]);
        if (currentUser.uid !== "null" && currentUser.email !== "null") {
            fetchBabySittingsFromFireBase(currentUser)
                .then((sessions) => {
                    if (!cancelled) setBabysittingState(sessions);
                    console.log(`✅ ${sessions.length} session(s) chargée(s) depuis Firebase`);
                })
                .catch((error) => {
                    console.error('❌ Erreur lors du chargement des sessions:', error);
                    if (!cancelled) setBabysittingState([]);
                }).finally(() => { if (!cancelled) setLoadedFor(sessionKey); });
        }
        return () => { cancelled = true; };
    }, [currentUser.uid, currentUser.email, currentUser.isAdmin, setBabysittingState]);

    useEffect(() => {
        let stopProfile: (() => void) | undefined;
        const stopAuth = firebaseAuth.onAuthStateChanged(user => {
            stopProfile?.();
            setResolved(!user);
            setCurrentUser(defaultAuth);
            setPendingApproval(false);
            setAccessDenied(false);
            if (!user) return;
            stopProfile = watchAuthorizedUser(user.uid, profile => {
                if (firebaseAuth.currentUser !== user) return;
                setResolved(true);
                setAccessDenied(!profile || (!profile.isActive && !profile.pending));
                setPendingApproval(!!profile?.pending && !profile.isActive);
                setCurrentUser(profile?.isActive ? {
                    id: user.uid,
                    uid: user.uid,
                    email: user.email || profile.email,
                    role: profile.role,
                    isAdmin: profile.role === 'admin'
                } : defaultAuth);
            });
        });
        return () => { stopProfile?.(); stopAuth(); };
    }, []);

    if (!resolved || (currentUser.uid !== "null" && loadedFor !== sessionKey)) {
        return <p role="status">Chargement…</p>;
    }

    if (pendingApproval) {
        return <PendingApproval />;
    }

    if (accessDenied) {
        return <AccessDenied />;
    }

    return (
        <AuthContext.Provider value={currentUser}>
            {children}
        </AuthContext.Provider>
    );
}

function AppRouter() {
    return (
        <RecoilRoot>
            <React.Suspense fallback={<div>Chargement…</div>}>
                <BrowserRouter>
                    <AuthProvider>
                        <AppRoutes />
                    </AuthProvider>
                </BrowserRouter>
            </React.Suspense>
        </RecoilRoot>
    );
}

export default AppRouter
