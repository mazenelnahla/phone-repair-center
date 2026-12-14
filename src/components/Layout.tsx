import React, { useState, ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HeaderNavbar, MobileBottomNavbar } from "./ui/NavigationBars";
import { AppSidebar } from "./ui/AppSidebar";
import { CommandPalette } from "./ui/CommandPalette";
import { AppShellProvider, useAppShell } from "../context/AppShellContext";
import { isActiveRepair } from "../DataHandle/storage";
import { useLanguage } from "../context/LanguageContext";
import { getSavedAvatarColor } from "../lib/avatarColors";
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

function AppShellLayoutInner({ children }: LayoutProps) {
  const navigate = useNavigate();
  const { isRtl } = useLanguage();
  const {
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    commandOpen,
    setCommandOpen,
  } = useAppShell();

  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarColor, setAvatarColor] = useState(getSavedAvatarColor);
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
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
    setAvatarColor(getSavedAvatarColor());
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
    const fetchActiveSessionsCount = async () => {
      try {
        const response = await fetch("/api/sessions");
        const sessions = response.ok ? await response.json() : [];
        if (active) setActiveSessionsCount(Array.isArray(sessions) ? sessions.filter(isActiveRepair).length : 0);
      } catch {
        // ignore background poll errors
      }
    };

    fetchActiveSessionsCount();
    const interval = setInterval(fetchActiveSessionsCount, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    const sessionId = localStorage.getItem("sessionId");
    if (sessionId) {
      try {
        await fetch("/api/auth/logout", { method: "POST" });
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
          onExpand={() => setSidebarOpen(true)}
          onCloseMobile={() => setSidebarOpen(false)}
          isAdmin={isAdmin}
          activeSessionsCount={activeSessionsCount}
          onLogout={handleLogout}
        />

        <main className="app-shell-workspace flex-1 min-w-0 overflow-y-auto shell-scroll p-4 sm:p-6">
          {children}
        </main>
      </div>

      <MobileBottomNavbar />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        isAdmin={isAdmin}
        theme={theme}
        toggleTheme={toggleTheme}
        toggleSidebar={toggleSidebar}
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
