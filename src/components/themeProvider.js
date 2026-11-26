"use client";
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

const ThemeContext = createContext({ darkMode: null, setDarkMode: () => {} });

export function useTheme() {
  return useContext(ThemeContext);
}

// The `dark` class on <html> is the single source of truth: the no-flash
// script in layout.js sets it before paint, setDarkMode changes it, and React
// reads it back through useSyncExternalStore (stable functions required).
function subscribe(onChange) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const getSnapshot = () => document.documentElement.classList.contains("dark");
// Unknown on the server; the client value is applied right after hydration.
const getServerSnapshot = () => null;

export default function ThemeProvider({ children }) {
  const darkMode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setDarkMode = useCallback((dark) => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, []);

  return (
    <ThemeContext.Provider value={{ darkMode, setDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}
