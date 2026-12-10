import React from "react";
import ReactDOM from "react-dom/client";
import HomePage from "./Home";
import AdminPage from "./Admin";
import Login from "./Login";
import VenueSetup from "./components/VenueSetup";
import LanguageSetup from "./components/LanguageSetup";
import { LicenseGuard } from "./components/LicenseGuard";
import { applyVenueBranding } from "./config/appConfig";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import "./styles/dark.css";
import "./styles/light.css";
import Layout from "./components/Layout";
import UsersManagement from "./UsersManagement";
import { initFontScale } from "./lib/fontScale";
import { applyThemePreference } from "./lib/theme";

initFontScale();
applyThemePreference();

import NotFound from "./NotFound";
import Profile from "./Profile";
import ReportsPage from "./Reports";
import MaintenancePage from "./Maintenance";
import PartsPage from "./Parts";

// Protected Route Component (only accessible when logged in)
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const sessionId = localStorage.getItem("sessionId");
  if (!sessionId) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

// Guest Route Component (only accessible when NOT logged in)
function GuestRoute({ children }: { children: React.ReactNode }) {
  const sessionId = localStorage.getItem("sessionId");
  if (sessionId) {
    return <Navigate to="/" replace />;
  }
  return children;
}

// Admin Route Component (only accessible by admins)
function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}

import { applyLanguagePreference, getSavedLanguage, LanguageProvider } from "./context/LanguageContext";

// Login Wrapper to handle Theme toggle on login page
function LoginWrapper() {
  const [theme, setTheme] = React.useState<"dark" | "light">(() => {
    return (localStorage.getItem("theme") as "dark" | "light") || "dark";
  });

  React.useEffect(() => {
    if (theme === "light") {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return <Login theme={theme} toggleTheme={toggleTheme} />;
}

const root = ReactDOM.createRoot(document.getElementById("root")!);

function renderApp(needsAdmin?: boolean) {
  root.render(
    <React.StrictMode>
      <LanguageProvider>
        <LicenseGuard>
          {needsAdmin !== undefined ? <VenueSetup needsAdmin={needsAdmin} /> : (
            <BrowserRouter>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <GuestRoute>
                      <LoginWrapper />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/*"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/Reports" element={<ReportsPage />} />
                          <Route path="/Maintenance" element={<MaintenancePage />} />
                          <Route path="/Parts" element={<PartsPage />} />
                          <Route path="/Profile" element={<Profile />} />
                          <Route
                            path="/Admin"
                            element={
                              <AdminRoute>
                                <AdminPage />
                              </AdminRoute>
                            }
                          />
                          <Route
                            path="/Users"
                            element={
                              <AdminRoute>
                                <UsersManagement />
                              </AdminRoute>
                            }
                          />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Layout>
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </BrowserRouter>
          )}
        </LicenseGuard>
      </LanguageProvider>
    </React.StrictMode>,
  );
}

async function boot() {
  const language = getSavedLanguage();
  if (!language) {
    root.render(<LanguageSetup onSelect={(selected) => {
      applyLanguagePreference(selected);
      void boot();
    }} />);
    return;
  }
  applyLanguagePreference(language);

  try {
    const response = await fetch("/api/setup");
    if (!response.ok && response.status !== 404) throw new Error("Setup status unavailable");
    if (response.headers.get("content-type")?.includes("application/json")) {
      const setup = await response.json().catch((error) => {
        if (response.status === 404) return null;
        throw error;
      });
      const { venue, needsAdmin } = setup ?? {};
      if (!venue && typeof needsAdmin === "boolean") {
        renderApp(needsAdmin);
        return;
      }
      if (venue) applyVenueBranding(venue);
    }
    if (localStorage.getItem("sessionId")) {
      const session = await fetch("/api/auth/session");
      if (session.status === 401) {
        for (const key of ["sessionId", "user_id", "username", "isAdmin", "email"]) localStorage.removeItem(key);
      } else if (session.ok) {
        const user = await session.json();
        localStorage.setItem("user_id", user.id);
        localStorage.setItem("username", user.name);
        localStorage.setItem("isAdmin", String(user.isAdmin));
        localStorage.setItem("email", user.email);
      }
    }
    renderApp();
  } catch {
    root.render(
      <main className="p-6">
        <p>{language === "ar" ? "تعذر تحميل التطبيق." : "Could not load the app."}</p>
        <button onClick={() => window.location.reload()}>{language === "ar" ? "إعادة المحاولة" : "Retry"}</button>
      </main>
    );
  }
}

void boot();
