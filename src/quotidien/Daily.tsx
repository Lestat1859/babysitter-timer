import { Home } from "./Home";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Link, NavLink, Navigate, useLocation } from "react-router-dom";
import { Timer, Sun, Moon, ChevronDown, LogOut } from "lucide-react";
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
  return (
    <header>
      <div className="bar">
        <Link to="/">
          <Timer aria-hidden /> BabySitter Timer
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
          {mode === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Compte">
            {user.email[0]?.toUpperCase()}
            <ChevronDown size={16} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-[90vw] p-2">
            <DropdownMenuLabel className="grid gap-2">
              {user.email}
              <Badge variant="secondary">
                {user.isAdmin ? "Administrateur" : "Utilisateur"}
              </Badge>
            </DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() => {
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
              <LogOut /> Se déconnecter
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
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
