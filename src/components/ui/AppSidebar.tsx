import { AppLogo } from "../../config/appConfig";
import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Archive,
  Package,
  ClipboardList,
  Check,
  Copy,
  Globe,
  LogOut,
  Shield,
  User,
  Users,
  Wrench,
  X,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";
import { SubscriptionSummary } from "./SubscriptionSummary";

interface NavItemConfig {
  to: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  end?: boolean;
}

interface AppSidebarProps {
  open: boolean;
  onExpand: () => void;
  onCloseMobile: () => void;
  isAdmin: boolean;
  activeSessionsCount?: number;
  onLogout: () => void;
}

export function AppSidebar({
  open,
  onExpand,
  onCloseMobile,
  isAdmin,
  activeSessionsCount = 0,
  onLogout,
}: AppSidebarProps) {
  const { language, isRtl, t } = useLanguage();
  const isAr = language === "ar";
  const [networkUrls, setNetworkUrls] = useState<string[]>([]);
  const networkLabel = isAr ? "عنوان الشبكة" : "Network address";
  const [copyResult, setCopyResult] = useState<{ url: string; copied: boolean } | null>(null);
  const copyLabel = isAr ? "نسخ الرابط الكامل" : "Copy full URL";
  const copiedLabel = isAr ? "تم نسخ الرابط" : "URL copied";
  const copyError = isAr ? "تعذر نسخ الرابط" : "Could not copy URL";

  useEffect(() => {
    if (!copyResult) return;
    const timeout = window.setTimeout(() => setCopyResult(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [copyResult]);

  const copyNetworkUrl = async (url: string, button: HTMLButtonElement) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyResult({ url, copied: true });
    } catch {
      // Browsers may disable the Clipboard API on local HTTP addresses.
      const field = document.createElement("textarea");
      field.value = url;
      field.readOnly = true;
      field.style.cssText = "position: fixed; top: 0; left: 0; opacity: 0;";
      document.body.append(field);
      try {
        field.select();
        setCopyResult({ url, copied: document.execCommand("copy") });
      } catch {
        setCopyResult({ url, copied: false });
      } finally {
        field.remove();
        button.focus({ preventScroll: true });
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const refreshAddresses = async () => {
      try {
        const response = await fetch("/api/local-network", { signal: controller.signal });
        if (!response.ok) return;
        const addresses: string[] = await response.json();
        if (controller.signal.aborted) return;
        setNetworkUrls(addresses.map((address) => {
          const url = new URL("/", window.location.origin);
          url.hostname = address;
          return url.origin;
        }));
      } catch {
        // Keep the current addresses if a refresh fails.
      }
    };
    void refreshAddresses();
    const interval = window.setInterval(refreshAddresses, 10000);
    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && window.innerWidth < 1024) {
        onCloseMobile();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onCloseMobile]);

  const workspaceItems: NavItemConfig[] = [
    {
      to: "/",
      label: t("jobs"),
      Icon: ClipboardList,
      badge: activeSessionsCount > 0 ? activeSessionsCount : undefined,
      end: true,
    },
  ];

  const operationsItems: NavItemConfig[] = [
    { to: "/Parts", label: t("partsCatalog"), Icon: Package },
    { to: "/Reports", label: isAr ? "المالية والأرشيف" : "Finance & History", Icon: Archive },
    { to: "/Maintenance", label: t("maintenanceNav"), Icon: Wrench },
  ];

  const adminItems: NavItemConfig[] = isAdmin
    ? [
        {
          to: "/Users",
          label: isAr ? "إدارة المستخدمين" : "Users Management",
          Icon: Users,
        },
        { to: "/Admin", label: t("adminMode"), Icon: Shield },
      ]
    : [];

  const renderLink = ({ to, label, Icon, badge, end }: NavItemConfig, collapsed: boolean, mobile: boolean) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={mobile ? onCloseMobile : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={`app-shell-nav-item relative flex min-h-11 items-center gap-3 rounded-xl text-sm transition-colors ${
        collapsed ? "w-10 justify-center" : "w-full px-3"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {badge !== undefined && (
        <span className={`app-shell-nav-badge ${collapsed ? "absolute top-0 end-0" : ""}`}>
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </NavLink>
  );

  const renderNavigation = (collapsed: boolean, mobile = false) => {
    const sections = [
      { title: isAr ? "مساحة العمل" : "Workspace", items: [...workspaceItems, ...operationsItems] },
      { title: isAr ? "الإدارة" : "Administration", items: adminItems },
    ];
    const signOut = isAr ? "تسجيل الخروج" : "Sign Out";

    return (
      <nav className="app-shell-nav flex min-h-0 flex-1 flex-col gap-3" aria-label={isAr ? "التنقل الرئيسي" : "Main navigation"}>
        <div className="flex-1 overflow-y-auto shell-scroll space-y-3">
          {sections.filter(({ items }) => items.length > 0).map(({ title, items }) => (
            <div key={title} className={`flex flex-col gap-1 ${collapsed ? "items-center" : ""}`}>
              {!collapsed && (
                <div className="px-3 pb-1 text-xs font-semibold text-[var(--shell-text-muted)]">{title}</div>
              )}
              {items.map((item) => renderLink(item, collapsed, mobile))}
            </div>
          ))}
        </div>

        <div className={`app-shell-sidebar-divider flex shrink-0 flex-col gap-1 border-t app-shell-divider pt-3 ${collapsed ? "items-center" : ""}`}>
          <SubscriptionSummary showDates collapsed={collapsed} onOpen={mobile ? onCloseMobile : undefined} />
                    {collapsed ? (
            <button
              type="button"
              onClick={onExpand}
              className="app-shell-nav-item flex min-h-11 w-10 items-center justify-center rounded-xl"
              aria-label={networkLabel}
              title={[networkLabel, ...networkUrls].join("\n")}
            >
              <Globe className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex gap-3 px-3 py-2 text-[var(--shell-text-secondary)]">
              <Globe className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold">{networkLabel}</div>
                <div className="max-h-20 space-y-1 overflow-y-auto shell-scroll">
                  {networkUrls.length ? networkUrls.map((url) => (
                    <div key={url} className="flex items-center gap-1">
                      <code dir="ltr" className="min-w-0 select-all break-all text-xs">{url}</code>
                      <button
                        type="button"
                        className="app-shell-btn grid h-6 w-6 shrink-0 place-items-center rounded-md"
                        aria-label={`${copyLabel} ${url}`}
                        title={copyResult?.url === url ? (copyResult.copied ? copiedLabel : copyError) : copyLabel}
                        onClick={(event) => void copyNetworkUrl(url, event.currentTarget)}
                      >
                        {copyResult?.url === url && copyResult.copied
                          ? <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>
                    </div>
                  )) : (
                    <span className="text-xs">{isAr ? "لا يوجد عنوان متاح" : "No address available"}</span>
                  )}
                </div>
                <span role="status" className="sr-only">{copyResult ? (copyResult.copied ? copiedLabel : copyError) : ""}</span>
              </div>
            </div>
          )}

          {renderLink({ to: "/Profile", label: t("profile"), Icon: User }, collapsed, mobile)}
          <button
            type="button"
            onClick={onLogout}
            aria-label={collapsed ? signOut : undefined}
            title={collapsed ? signOut : undefined}
            className={`app-shell-nav-item app-shell-sign-out flex min-h-11 items-center gap-3 rounded-xl text-sm ${
              collapsed ? "w-10 justify-center" : "w-full px-3"
            }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>{signOut}</span>}
          </button>
        </div>
      </nav>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`app-shell-panel hidden lg:flex flex-col shrink-0 py-3 px-2 transition-all duration-200 select-none ${
          open ? "w-[var(--shell-sidebar-w)]" : "w-[var(--shell-sidebar-collapsed-w)]"
        }`}
      >
        {renderNavigation(!open)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/60 light:bg-white/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          >
            <motion.aside
              initial={{ x: isRtl ? 280 : -280 }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? 280 : -280 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="app-shell-drawer app-shell-panel h-full w-72 max-w-[calc(100%_-_3rem)] p-4 flex flex-col"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AppLogo className="h-5 w-5 shrink-0" iconClassName="h-5 w-5 text-[var(--shell-text)]" />
                  <span className="font-semibold text-sm">
                    {t("appName")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label={isAr ? "إغلاق القائمة" : "Close navigation"}
                  className="app-shell-btn p-1.5 rounded-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderNavigation(false, true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
