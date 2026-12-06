const STORAGE_KEY = "app_font_scale";
export const DEFAULT_FONT_SCALE = 100;
export const MIN_FONT_SCALE = 90;
export const MAX_FONT_SCALE = 135;

export function clampFontScale(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_FONT_SCALE;
  return Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, Math.round(value)));
}

export function getStoredFontScale(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FONT_SCALE;
    return clampFontScale(Number(raw));
  } catch {
    return DEFAULT_FONT_SCALE;
  }
}

export function applyFontScale(scale: number): number {
  const next = clampFontScale(scale);
  if (typeof document !== "undefined") {
    document.documentElement.style.fontSize =
      next === DEFAULT_FONT_SCALE ? "" : `${next}%`;
  }
  try {
    if (next === DEFAULT_FONT_SCALE) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, String(next));
    }
  } catch {
    // ignore storage errors
  }
  return next;
}

export function initFontScale(): void {
  const scale = getStoredFontScale();
  if (scale !== DEFAULT_FONT_SCALE && typeof document !== "undefined") {
    document.documentElement.style.fontSize = `${scale}%`;
  }
}
