import { NetworkAddress } from "./NetworkAddress";
import { SubscriptionSummary } from "./SubscriptionSummary";
import { useSubscription } from "../LicenseGuard";
import { AppLogo } from "../../config/appConfig";
import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Globe,
  LogOut,
  Menu,
  PanelLeft,
  Search,
  TrendingUp,
  User,
  Wrench,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";
import { getAvatarColorClass } from "../../lib/avatarColors";

interface HeaderNavbarProps {
  sidebarOpen: boolean;
  onOpenCommand: () => void;
  onToggleSidebar: () => void;
  theme: "dark" | "light";
  themePreference: "system" | "light" | "dark";
  onSelectTheme: (pref: "system" | "light" | "dark") => void;
  username: string;
  isAdmin: boolean;
  avatarColor: string;
  onLogout: () => void;
}

export function HeaderNavbar({
  sidebarOpen,
  onOpenCommand,
  onToggleSidebar,
  theme,
  themePreference,
  onSelectTheme,
  username,
  isAdmin,
  avatarColor,
  onLogout,
}: HeaderNavbarProps) {
  const { language, toggleLanguage, t, isRtl } = useLanguage();
  const location = useLocation();
  const isAr = language === "ar";

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileMenuOpen]);

  const getCurrentBreadcrumb = (): string => {
    switch (location.pathname.toLowerCase().replace(/\/$/, "") || "/") {
      case "/":
        return t("jobs");
      case "/reports":
        return isAr ? "المالية والأرشيف" : "Finance & History";
      case "/parts":
        return t("partsCatalog");
      case "/maintenance":
        return t("maintenanceNav");
      case "/users":
        return isAr ? "إدارة المستخدمين" : "Users Management";
      case "/admin":
        return t("adminMode");
      case "/profile":
        return t("profile");
      default:
        return "";
    }
  };

  const breadcrumb = getCurrentBreadcrumb();
  const BreadcrumbSeparator = isRtl ? ChevronLeft : ChevronRight;

  return (
    <header className="app-shell-header w-full shrink-0 select-none pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center justify-between gap-2 px-2.5 sm:px-3 lg:h-[var(--shell-topbar-h)]">
        {/* Left: Sidebar Toggle + Brand + Breadcrumb */}
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="app-shell-btn grid h-10 w-10 shrink-0 place-items-center rounded-lg lg:h-8 lg:w-8"
            aria-label={isAr ? "تبديل القائمة" : "Toggle navigation"}
            aria-expanded={sidebarOpen}
            title={isAr ? "تبديل القائمة" : "Toggle navigation ([)"}
          >
            <Menu className="h-5 w-5 lg:hidden" />
            <PanelLeft className="h-4 w-4 hidden lg:block" />
          </button>

          <NavLink to="/" className="flex items-center gap-2 min-w-0">
            <AppLogo className="h-5 w-5 shrink-0" iconClassName="h-5 w-5 text-[var(--shell-text)]" />
            <span className="text-sm font-semibold tracking-tight truncate">
              {t("appName")}
            </span>
          </NavLink>

          {breadcrumb && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[var(--shell-text-muted)] min-w-0">
              <BreadcrumbSeparator className="h-3.5 w-3.5 shrink-0 opacity-60 light:opacity-100" />
              <span className="font-medium text-[var(--shell-text-secondary)] truncate">
                {breadcrumb}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommand}
            className="app-shell-btn flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg sm:h-8 sm:w-8 xl:w-auto xl:px-2.5"
            aria-label={isAr ? "انتقال سريع" : "Quick jump"}
            aria-keyshortcuts="Control+K Meta+K"
          >
            <Search className="h-[18px] w-[18px]" />
            <span className="hidden text-xs font-medium xl:inline">{isAr ? "انتقال سريع" : "Quick jump"}</span>
          </button>
          <div className="app-shell-navbar-divider mx-0.5 hidden h-4 w-px bg-[var(--shell-border)] sm:block" aria-hidden="true" />

          {/* User Avatar Dropdown */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="app-shell-btn flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg sm:h-8 sm:w-auto sm:px-2"
              aria-label={isAr ? "قائمة الحساب" : "Account menu"}
              aria-expanded={profileMenuOpen}
            >
              <div
                className={`h-7 w-7 rounded-full sm:h-6 sm:w-6 ${getAvatarColorClass(
                  avatarColor
                )} flex items-center justify-center text-xs font-bold text-white shrink-0 user-avatar-letter`}
              >
                {(username || "U").charAt(0).toUpperCase()}
              </div>
              <span className="hidden max-w-[100px] truncate text-xs font-medium sm:inline">
                {username}
              </span>
            </button>

            {profileMenuOpen && (
              <div className="app-shell-popover absolute end-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem-env(safe-area-inset-top))] overflow-y-auto shell-scroll rounded-2xl p-2 z-50 space-y-1">
                <div className="px-2.5 py-2 border-b app-shell-divider">
                  <div className="text-xs font-semibold truncate">{username}</div>
                  <div className="text-[11px] text-[var(--shell-text-muted)]">
                    {isAdmin
                      ? isAr
                        ? "مدير النظام"
                        : "Administrator"
                      : isAr
                        ? "موظف"
                        : "Staff"}
                  </div>
                </div>

                <Link
                  to="/Profile"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs hover:bg-[var(--shell-hover)]"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{t("profile")}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    toggleLanguage();
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs hover:bg-[var(--shell-hover)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="h-3.5 w-3.5" />
                    <span>{isAr ? "اللغة" : "Language"}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--shell-text-muted)]">
                    {isAr ? "EN" : "AR"}
                  </span>
                </button>

                <div className="px-2.5 py-2 space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--shell-text-muted)]">
                    {isAr ? "المظهر" : "Appearance"}
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/20 light:bg-slate-200/70 p-1">
                    {(
                      [
                        { id: "system", label: isAr ? "النظام" : "System" },
                        { id: "light", label: isAr ? "فاتح" : "Light" },
                        { id: "dark", label: isAr ? "داكن" : "Dark" },
                      ] as const
                    ).map((opt) => {
                      const active = themePreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            onSelectTheme(opt.id);
                          }}
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "text-[var(--shell-text-muted)] hover:bg-[var(--shell-hover)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-y app-shell-divider py-1">
                  <NetworkAddress />
                  <SubscriptionSummary showDates onOpen={() => setProfileMenuOpen(false)} />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onLogout();
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-red-500/10 transition-colors ${
                    theme === "light" ? "text-red-600" : "text-red-400"
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <ExpiryReminder />
    </header>
  );
}

function ExpiryReminder() {
  const subscription = useSubscription();
  const { isRtl } = useLanguage();
  const days = subscription?.status.daysRemaining;
  if (!subscription || days == null || days > 3 || days <= 0) return null;

  const message = isRtl
    ? ["", "ينتهي الاشتراك خلال ٢٤ ساعة", "ينتهي الاشتراك خلال يومين", "ينتهي الاشتراك خلال ٣ أيام"][days]
    : days === 1 ? "Subscription expires within 24 hours" : `Subscription expires within ${days} days`;

  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-950">
      <span>{message}</span>
      {subscription.status.isHost !== false ? (
        <button type="button" className="font-semibold underline underline-offset-2" onClick={subscription.openLicenseDialog}>
          {isRtl ? "تجديد الاشتراك" : "Renew subscription"}
        </button>
      ) : (
        <span>{isRtl ? "جدّد الاشتراك من الكمبيوتر المضيف" : "Renew on the host computer"}</span>
      )}
    </div>
  );
}

export function MobileBottomNavbar() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const links = [
    { to: "/", label: isAr ? "الإصلاحات" : "Repairs", Icon: ClipboardList, end: true },
    { to: "/Reports", label: isAr ? "المالية" : "Reports", Icon: TrendingUp },
    { to: "/Maintenance", label: isAr ? "الصيانة" : "Repair", Icon: Wrench },
    { to: "/Profile", label: isAr ? "حسابي" : "Profile", Icon: User },
  ];

  return (
    <nav aria-label={isAr ? "التنقل السريع" : "Quick navigation"} className="app-shell-nav app-shell-mobile-nav grid shrink-0 grid-cols-4 items-stretch gap-0.5 px-1.5 pt-1.5 select-none lg:hidden">
      {links.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className="app-shell-mobile-link flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11.5px] leading-tight font-medium transition-colors"
        >
          <Icon className="h-5 w-5 shrink-0" />
          <span className="max-w-full truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
