import {RecoilRoot, useSetRecoilState} from "recoil";
import React, {useEffect, useState} from "react";
import AuthContext from "../../context/auth-context";
import {createBrowserRouter, RouterProvider} from "react-router-dom";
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

const privateRouter = createBrowserRouter([
    {
        path: "/",
        element: <View/>,
    },
    {
        path: "/admin",
        element: <AdminPanel/>
    },
    {
        path: "/babysitting/add",
        element: <Babysitting/>
    },
    {
        path: "/babysitting/edit/:idBabysitting",
        element: <Babysitting/>
    },
    {
        path: "/login",
        element: <AuthContainer/>
    },
    {
        path: "*",
        element: <ErrorPage/>
    },
]);

const publicRouter = createBrowserRouter ([
    {
        path: "/",
        element: <AuthContainer/>
    },
    {
        path: "/login",
        element: <AuthContainer/>
    },
    {
        path: "*",
        element: <ErrorPage/>
    },
]);

// Composant interne qui gère la synchronisation avec Recoil
function AuthProvider({ children }: { children: React.ReactNode }) {
    const setAuthState = useSetRecoilState(authState);
    const setBabysittingState = useSetRecoilState(babysittingState);
    const [currentUser, setCurrentUser] = useState(defaultAuth);
    const [accessDenied, setAccessDenied] = useState(false);
    const [pendingApproval, setPendingApproval] = useState(false);

    // Synchroniser AuthContext avec Recoil authState
    useEffect(() => {
        setAuthState(currentUser);
    }, [currentUser, setAuthState]);

    // Charger les sessions depuis Firebase une seule fois après authentification
    useEffect(() => {
        let cancelled = false;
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
                });
        }
        return () => { cancelled = true; };
    }, [currentUser.uid, currentUser.email, currentUser.isAdmin, setBabysittingState]);

    useEffect(() => {
        let stopProfile: (() => void) | undefined;
        const stopAuth = firebaseAuth.onAuthStateChanged(user => {
            stopProfile?.();
            setCurrentUser(defaultAuth);
            setPendingApproval(false);
            setAccessDenied(false);
            if (!user) return;
            stopProfile = watchAuthorizedUser(user.uid, profile => {
                if (firebaseAuth.currentUser !== user) return;
                setAccessDenied(!profile);
                setPendingApproval(!!profile && !profile.isActive);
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
            <React.Suspense fallback={<div>Loading...</div>}>
                <AuthProvider>
                    <AuthContext.Consumer>
                        {(currentUser) => (
                            (currentUser.email !== "") && (currentUser.email !== "null") ? (
                                <RouterProvider router={privateRouter} />
                            ) : (
                                <RouterProvider router={publicRouter} />
                            )
                        )}
                    </AuthContext.Consumer>
                </AuthProvider>
            </React.Suspense>
        </RecoilRoot>
    );
}

export default AppRouter
