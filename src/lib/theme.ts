export type ThemePreference = "system" | "dark" | "light";
export type ResolvedTheme = "dark" | "light";

const STORAGE_KEY = "theme";
const MEDIA_QUERY = "(prefers-color-scheme: light)";

export function getThemePreference(): ThemePreference {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "dark" || saved === "light" || saved === "system") {
    return saved;
  }
  return "system";
}

export function resolveTheme(pref: ThemePreference = getThemePreference()): ResolvedTheme {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia(MEDIA_QUERY).matches ? "light" : "dark";
  }
  return "dark";
}

export function applyThemePreference(pref: ThemePreference = getThemePreference()): ResolvedTheme {
  const resolved = resolveTheme(pref);
  document.documentElement.classList.toggle("light", resolved === "light");
  document.documentElement.classList.toggle("dark", resolved === "dark");
  return resolved;
}

export function setThemePreference(pref: ThemePreference): ResolvedTheme {
  localStorage.setItem(STORAGE_KEY, pref);
  const resolved = applyThemePreference(pref);
  window.dispatchEvent(new Event("theme-changed"));
  return resolved;
}

export function subscribeThemeUpdates(onUpdate: () => void): () => void {
  window.addEventListener("theme-changed", onUpdate);
  const mql =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(MEDIA_QUERY)
      : null;
  if (mql) {
    mql.addEventListener("change", onUpdate);
  }
  return () => {
    window.removeEventListener("theme-changed", onUpdate);
    if (mql) {
      mql.removeEventListener("change", onUpdate);
    }
  };
}
