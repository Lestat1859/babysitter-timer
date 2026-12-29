import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { Toaster } from "sonner";
type Mode = "light" | "dark";
export const ThemeContext = createContext<{
  mode: Mode;
  toggleColorMode: () => void;
}>({ mode: "light", toggleColorMode: () => {} });
export const useThemeContext = () => useContext(ThemeContext);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => {
    const saved = localStorage.getItem("themeMode");
    return saved === "dark" || saved === "light"
      ? saved
      : matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  });
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);
  function toggleColorMode() {
    const next = mode === "dark" ? "light" : "dark";
    localStorage.setItem("themeMode", next);
    setMode(next);
  }
  return (
    <ThemeContext.Provider value={{ mode, toggleColorMode }}>
      {children}
      <Toaster theme={mode} duration={3000} closeButton />
    </ThemeContext.Provider>
  );
}
