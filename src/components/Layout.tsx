import React, { useState, ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HeaderNavbar, MobileBottomNavbar } from "./ui/NavigationBars";
import { AppSidebar } from "./ui/AppSidebar";
import { RightContextPanel, ShellStationSummary } from "./ui/RightContextPanel";
import { CommandPalette } from "./ui/CommandPalette";
import { AppShellProvider, useAppShell } from "../context/AppShellContext";
import { isActiveRepair } from "../DataHandle/storage";
import { useLanguage } from "../context/LanguageContext";
import {
  applyThemePreference,
  getThemePreference,
  resolveTheme,
  setThemePreference,
  subscribeThemeUpdates,
} from "../lib/theme";
interface LayoutProps {
  children: ReactNode;
}

const DEFAULT_SUMMARY: ShellStationSummary = {
  totalStations: 0,
  activeSessions: 0,
  maintenanceCount: 0,
};

function AppShellLayoutInner({ children }: LayoutProps) {
  const navigate = useNavigate();
  const { isRtl } = useLanguage();
  const {
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    rightPanelOpen,
    toggleRightPanel,
    commandOpen,
    setCommandOpen,
  } = useAppShell();

  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarColor, setAvatarColor] = useState(
    () => localStorage.getItem("avatarColor") || "emerald"
  );
  const [summary, setSummary] = useState<ShellStationSummary>(DEFAULT_SUMMARY);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    applyThemePreference()
  );
  const [themePreference, setThemePreferenceState] = useState<"system" | "light" | "dark">(() =>
    getThemePreference()
  );

  const handleSelectTheme = (pref: "system" | "light" | "dark") => {
    setThemePreferenceState(pref);
    setTheme(setThemePreference(pref));
  };

  const toggleTheme = () => {
    const next: "dark" | "light" =
      resolveTheme(getThemePreference()) === "dark" ? "light" : "dark";
    handleSelectTheme(next);
  };


  const loadProfile = () => {
    setUsername(localStorage.getItem("username") || "User");
    setIsAdmin(localStorage.getItem("isAdmin") === "true");
    setAvatarColor(localStorage.getItem("avatarColor") || "emerald");
  };

  useEffect(() => {
    loadProfile();
    const unsubTheme = subscribeThemeUpdates(() => {
      setTheme(applyThemePreference(getThemePreference()));
    });
    window.addEventListener("profile-updated", loadProfile);
    return () => {
      unsubTheme();
      window.removeEventListener("profile-updated", loadProfile);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchSummary = async () => {
      try {
        const [stationsRes, sessionsRes, maintRes] = await Promise.all([
          fetch("/api/stations"),
          fetch("/api/sessions"),
          fetch("/api/maintenance"),
        ]);

        const stations = stationsRes.ok ? await stationsRes.json() : [];
        const sessions = sessionsRes.ok ? await sessionsRes.json() : [];
        const maint = maintRes.ok ? await maintRes.json() : [];

        if (!active) return;

        const activeList = Array.isArray(sessions)
          ? sessions.filter(isActiveRepair)
          : [];
        const activeSessions = activeList.length;
        const maintenanceCount = Array.isArray(maint)
          ? maint.filter((m: any) => m.status === "Under Maintenance").length
          : 0;

        setSummary({
          totalStations: Array.isArray(stations) ? stations.length : 0,
          activeSessions,
          maintenanceCount,
        });
      } catch {
        // ignore background poll errors
      }
    };

    fetchSummary();
    const interval = setInterval(fetchSummary, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    const sessionId = localStorage.getItem("sessionId");
    if (sessionId) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
      } catch {
        // ignore logout error
      }
    }
    localStorage.removeItem("sessionId");
    localStorage.removeItem("user_id");
    localStorage.removeItem("username");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("email");
    navigate("/login");
  };

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="app-shell-chrome h-dvh w-full overflow-hidden flex flex-col"
    >
      <HeaderNavbar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        onOpenCommand={() => setCommandOpen(true)}
        onToggleRightPanel={toggleRightPanel}
        rightPanelOpen={rightPanelOpen}
        theme={theme}
        themePreference={themePreference}
        onSelectTheme={handleSelectTheme}
        username={username}
        isAdmin={isAdmin}
        avatarColor={avatarColor}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-h-0 flex gap-[10px] px-0 lg:px-[10px] pb-0 lg:pb-[10px]">
        <AppSidebar
          open={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          isAdmin={isAdmin}
          activeSessionsCount={summary.activeSessions}
          onLogout={handleLogout}
        />

        <main className="app-shell-workspace flex-1 min-w-0 overflow-y-auto shell-scroll p-4 sm:p-6">
          {children}
        </main>

        <RightContextPanel
          open={rightPanelOpen}
          onClose={toggleRightPanel}
          summary={summary}
        />
      </div>

      <MobileBottomNavbar />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        isAdmin={isAdmin}
        theme={theme}
        toggleTheme={toggleTheme}
        toggleSidebar={toggleSidebar}
        toggleRightPanel={toggleRightPanel}
      />

    </div>
  );
}

export function Layout({ children }: LayoutProps) {
  return (
    <AppShellProvider>
      <AppShellLayoutInner>{children}</AppShellLayoutInner>
    </AppShellProvider>
  );
}

export default Layout;
