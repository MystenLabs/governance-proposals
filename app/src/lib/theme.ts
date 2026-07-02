import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "voting:theme";

function read(): Theme {
  return (localStorage.getItem(KEY) as Theme | null) ?? "light";
}

function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

// Apply on import — runs before React mounts, so there is no theme flash.
apply(read());

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(read);
  useEffect(() => {
    apply(theme);
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return {
    theme,
    toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
  };
}
