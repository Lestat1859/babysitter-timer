import { SessionLoading } from "../../quotidien/Loading";
import { RecoilRoot } from "recoil";
import Daily from "../../quotidien/Daily";
import React, { useEffect, useState } from "react";
import AuthContext from "../../context/auth-context";
import {
  createBrowserRouter,
  RouterProvider,
  ScrollRestoration,
  Navigate,
  Routes,
  Route,
} from "react-router-dom";
import AuthContainer from "../Auth/AuthContainer";
import { firebaseAuth } from "../../utils/firebase";
import { defaultAuth } from "../../interfaces/IAuth";
import ErrorPage from "../Error/ErrorPage";
import AccessDenied from "../Auth/AccessDenied";
import PendingApproval from "../Auth/PendingApproval";
import {
  recordIdentity,
  watchAuthorizedUser,
} from "../../services/AuthorizedUsersService";

function AppRoutes() {
  const user = React.useContext(AuthContext);
  if (user.uid !== "null")
    return (
      <Daily
        key={JSON.stringify([user.uid, user.email, user.role])}
        user={user}
      />
    );
  return (
    <Routes>
      <Route path="/" element={<AuthContainer />} />
      <Route path="/login" element={<AuthContainer />} />
      <Route path="/admin/*" element={<Navigate to="/login" replace />} />
      <Route path="/babysitting/*" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<ErrorPage />} />
    </Routes>
  );
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [resolved, setResolved] = useState(false);
  const [currentUser, setCurrentUser] = useState(defaultAuth);
  const [accessDenied, setAccessDenied] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);

  useEffect(() => {
    let previousUid: string | undefined;
    let stopProfile: (() => void) | undefined;
    const stopAuth = firebaseAuth.onAuthStateChanged((user) => {
      stopProfile?.();
      if (previousUid && previousUid !== user?.uid)
        sessionStorage.removeItem("selection:" + previousUid);
      previousUid = user?.uid;
      setResolved(!user);
      setCurrentUser(defaultAuth);
      setPendingApproval(false);
      setAccessDenied(false);
      if (!user) return;
      stopProfile = watchAuthorizedUser(user.uid, (profile) => {
        if (firebaseAuth.currentUser !== user) return;
        if (!profile?.isActive || profile.role !== "admin")
          sessionStorage.removeItem("selection:" + user.uid);
        if (!profile && user.email)
          void recordIdentity(user.uid, user.email).catch(() =>
            console.warn("Association indisponible. Reconnectez-vous."),
          );
        setResolved(true);
        setAccessDenied(!profile || (!profile.isActive && !profile.pending));
        setPendingApproval(!!profile?.pending && !profile.isActive);
        setCurrentUser(
          profile?.isActive
            ? {
                id: user.uid,
                uid: user.uid,
                email: user.email || profile.email,
                role: profile.role,
                isAdmin: profile.role === "admin",
              }
            : defaultAuth,
        );
      });
    });
    return () => {
      stopProfile?.();
      stopAuth();
    };
  }, []);

  if (!resolved) {
    return <SessionLoading />;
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
      <ScrollRestoration />
    </AuthContext.Provider>
  );
}

const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    ),
  },
]);
function AppRouter() {
  return (
    <RecoilRoot>
      <React.Suspense fallback={<SessionLoading />}>
        <RouterProvider router={router} />
      </React.Suspense>
    </RecoilRoot>
  );
}

export default AppRouter;
