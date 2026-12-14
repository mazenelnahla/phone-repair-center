import { AppLogo } from "../../config/appConfig";
import React, { useEffect } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Archive,
  Package,
  ClipboardList,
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
  onCloseMobile: () => void;
  isAdmin: boolean;
  activeSessionsCount?: number;
  onLogout: () => void;
}

export function AppSidebar({
  open,
  onCloseMobile,
  isAdmin,
  activeSessionsCount = 0,
  onLogout,
}: AppSidebarProps) {
  const { language, isRtl, t } = useLanguage();
  const isAr = language === "ar";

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
