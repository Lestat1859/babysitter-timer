import { Home } from "./Home";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, useLocation } from "react-router-dom";
import TimerOutlined from "@mui/icons-material/TimerOutlined";
import type { IAuth } from "../interfaces/IAuth";
import { firebaseAuth } from "../utils/firebase";
import { useThemeContext } from "../context/theme-context";
import "./daily.css";
const links = {
  "/": "Bilan",
  "/admin/utilisateurs": "Utilisateurs",
  "/admin/tarifs": "Tarifs",
  "/admin/statistiques": "Statistiques",
};
function Header({ user }: { user: IAuth }) {
  const { mode, toggleColorMode } = useThemeContext();
  const [open, show] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useEffect(() => show(false), [location]);
  useEffect(() => {
    function close(e: PointerEvent) {
      if (
        !menu.current?.contains(e.target as Node) &&
        !button.current?.contains(e.target as Node)
      )
        show(false);
    }
    function escape(e: KeyboardEvent) {
      if (open && e.key === "Escape") {
        show(false);
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <header>
      <div className="bar">
        <Link to="/">
          <TimerOutlined /> BabySitter Timer
        </Link>
        {user.isAdmin && (
          <nav>
            {Object.entries(links).map(([path, name]) => (
              <NavLink key={path} to={path} end>
                {name}
              </NavLink>
            ))}
          </nav>
        )}
        <button
          aria-label="Thème"
          aria-pressed={mode === "dark"}
          onClick={toggleColorMode}
        >
          {mode === "dark" ? "☀" : "☾"}
        </button>
        <button
          aria-label="Compte"
          aria-expanded={open}
          ref={button}
          onClick={() => show(!open)}
        >
          {user.email[0]?.toUpperCase()} ⌄
        </button>
        {open && (
          <div className="panel account" ref={menu}>
            {user.email}
            <p>{user.isAdmin ? "Administrateur" : "Utilisateur"}</p>
            <button
              onClick={() => {
                if (
                  !document.querySelector("[data-dirty=true]") ||
                  confirm("Abandonner la saisie ?")
                ) {
                  document
                    .querySelector("[data-dirty=true]")
                    ?.removeAttribute("data-dirty");
                  sessionStorage.removeItem("selection:" + user.uid);
                  void firebaseAuth.signOut();
                }
              }}
            >
              Se déconnecter
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
export default function Daily({ user }: { user: IAuth }) {
  const { mode } = useThemeContext();
  const { pathname } = useLocation();
  if (pathname === "/admin" && user.isAdmin)
    return <Navigate replace to="/admin/utilisateurs" />;
  if (pathname === "/login" || (!user.isAdmin && pathname.startsWith("/admin")))
    return <Navigate replace to="/" />;
  return (
    <div className={"daily " + mode}>
      <Header user={user} />
      <main>
        <Home user={user} />
      </main>
    </div>
  );
}
