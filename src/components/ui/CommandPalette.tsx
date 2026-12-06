import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  Smartphone,
  Globe,
  Moon,
  PanelLeft,
  PanelRight,
  Search,
  Shield,
  Sun,
  User,
  Users,
  Wrench,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  keywords: string;
  Icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  toggleSidebar: () => void;
  toggleRightPanel: () => void;
}

export function CommandPalette({
  open,
  onClose,
  isAdmin,
  theme,
  toggleTheme,
  toggleSidebar,
  toggleRightPanel,
}: CommandPaletteProps) {
  const { language, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isAr = language === "ar";

  const items: CommandItem[] = useMemo(() => {
    const navGroup = isAr ? "التنقل" : "Navigation";
    const actionGroup = isAr ? "الإجراءات" : "Actions";
    const list: CommandItem[] = [
      {
        id: "nav-home",
        label: t("jobs"),
        group: navGroup,
        keywords: "dashboard home phone repairs open tickets",
        Icon: Smartphone,
        action: () => navigate("/"),
      },
      {
        id: "nav-reports",
        label: isAr ? "المالية والأرشيف" : "Finance & History",
        group: navGroup,
        keywords: "history archive search records sessions profits financials revenue money reports",
        Icon: Archive,
        action: () => navigate("/Reports"),
      },
      {
        id: "nav-maintenance",
        label: t("maintenanceNav"),
        group: navGroup,
        keywords: "maintenance stations repair schedule",
        Icon: Wrench,
        action: () => navigate("/Maintenance"),
      },
      {
        id: "nav-profile",
        label: t("profile"),
        group: navGroup,
        keywords: "profile settings account password",
        Icon: User,
        action: () => navigate("/Profile"),
      },
    ];

    if (isAdmin) {
      list.push(
        {
          id: "nav-users",
          label: isAr ? "إدارة المستخدمين" : "Users Management",
          group: navGroup,
          keywords: "users staff roles permissions",
          Icon: Users,
          action: () => navigate("/Users"),
        },
        {
          id: "nav-admin",
          label: t("adminMode"),
          group: navGroup,
          keywords: "admin settings stations pricing menu license",
          Icon: Shield,
          action: () => navigate("/Admin"),
        }
      );
    }

    list.push(
      {
        id: "act-theme",
        label:
          theme === "dark"
            ? isAr
              ? "التبديل إلى الوضع الفاتح"
              : "Switch to Light Theme"
            : isAr
              ? "التبديل إلى الوضع الداكن"
              : "Switch to Dark Theme",
        group: actionGroup,
        keywords: "theme dark light mode appearance",
        Icon: theme === "dark" ? Sun : Moon,
        action: toggleTheme,
      },
      {
        id: "act-lang",
        label: isAr ? "Switch to English" : "التبديل إلى العربية",
        group: actionGroup,
        keywords: "language arabic english rtl ltr",
        Icon: Globe,
        action: toggleLanguage,
      },
      {
        id: "act-sidebar",
        label: isAr ? "إظهار/إخفاء القائمة الجانبية" : "Toggle Left Sidebar",
        group: actionGroup,
        keywords: "sidebar panel collapse expand",
        Icon: PanelLeft,
        action: toggleSidebar,
      },
      {
        id: "act-right",
        label: isAr ? "إظهار/إخفاء لوحة المعلومات" : "Toggle Context Panel",
        group: actionGroup,
        keywords: "right panel context inspector",
        Icon: PanelRight,
        action: toggleRightPanel,
      }
    );

    return list;
  }, [isAdmin, isAr, navigate, t, theme, toggleLanguage, toggleRightPanel, toggleSidebar, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
      onClose();
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const arr = map.get(item.group) || [];
      arr.push(item);
      map.set(item.group, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  let flatIdx = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-[12vh] px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            className="app-shell-popover w-full max-w-lg rounded-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b app-shell-divider">
              <Search className="h-4 w-4 text-[var(--shell-text-muted)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAr ? "ابحث عن صفحة أو إجراء..." : "Jump to page or run action..."
                }
                className="app-shell-bare-input w-full text-sm focus:outline-none"
              />
              <kbd className="app-shell-kbd text-[10px] font-mono px-1.5 py-0.5 rounded">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto shell-scroll p-2 space-y-3">
              {grouped.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--shell-text-muted)]">
                  {isAr ? "لا توجد نتائج مطابقة" : "No matching commands"}
                </div>
              ) : (
                grouped.map(([group, groupItems]) => (
                  <div key={group} className="space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--shell-text-muted)]">
                      {group}
                    </div>
                    {groupItems.map((item) => {
                      flatIdx += 1;
                      const currentIdx = flatIdx;
                      const active = currentIdx === selectedIndex;
                      const Icon = item.Icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(currentIdx)}
                          onClick={() => {
                            item.action();
                            onClose();
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-start transition-colors ${
                            active
                              ? "bg-[var(--shell-active-bg)] text-[var(--shell-active-text)] font-medium"
                              : "text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)]"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
