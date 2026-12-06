import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

export interface RightPanelOverride {
  title: string;
  subtitle?: string;
  content: ReactNode;
}

interface AppShellContextValue {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSidebar: () => void;
  rightPanelOpen: boolean;
  setRightPanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleRightPanel: () => void;
  rightPanelOverride: RightPanelOverride | null;
  setRightPanelOverride: (panel: RightPanelOverride | null) => void;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

const SIDEBAR_STORAGE_KEY = "app-shell:sidebar-open";
const RIGHT_PANEL_STORAGE_KEY = "app-shell:right-panel-open";

function getInitialSidebarState(): boolean {
  if (typeof window === "undefined") return true;
  if (window.innerWidth < 1024) return false;
  const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
  return saved === null ? true : saved === "true";
}

function getInitialRightPanelState(): boolean {
  if (typeof window === "undefined") return false;
  if (window.innerWidth < 1280) return false;
  const saved = localStorage.getItem(RIGHT_PANEL_STORAGE_KEY);
  return saved === null ? false : saved === "true";
}

export function AppShellProvider({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(getInitialSidebarState);
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(getInitialRightPanelState);
  const [rightPanelOverride, setRightPanelOverride] = useState<RightPanelOverride | null>(null);
  const [commandOpen, setCommandOpen] = useState<boolean>(false);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      if (window.innerWidth >= 1024) {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      }
      return next;
    });
  }, []);

  const toggleRightPanel = useCallback(() => {
    setRightPanelOpen((prev) => {
      const next = !prev;
      if (window.innerWidth >= 1280) {
        localStorage.setItem(RIGHT_PANEL_STORAGE_KEY, String(next));
      }
      return next;
    });
  }, []);

  // Responsive breakpoint sync
  useEffect(() => {
    let wasDesktop = window.innerWidth >= 1024;
    let wasWide = window.innerWidth >= 1280;

    const handleResize = () => {
      const isDesktop = window.innerWidth >= 1024;
      const isWide = window.innerWidth >= 1280;

      if (isDesktop !== wasDesktop) {
        wasDesktop = isDesktop;
        if (isDesktop) {
          const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
          setSidebarOpen(saved === null ? true : saved === "true");
        } else {
          setSidebarOpen(false);
        }
      }

      if (isWide !== wasWide) {
        wasWide = isWide;
        if (!isWide) {
          setRightPanelOpen(false);
        }
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K (Quick Jump), [ (Left Sidebar), ] (Right Panel)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "[") {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key === "]") {
        e.preventDefault();
        toggleRightPanel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar, toggleRightPanel]);

  return (
    <AppShellContext.Provider
      value={{
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
        rightPanelOpen,
        setRightPanelOpen,
        toggleRightPanel,
        rightPanelOverride,
        setRightPanelOverride,
        commandOpen,
        setCommandOpen,
      }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error("useAppShell must be used within an AppShellProvider");
  }
  return ctx;
}
