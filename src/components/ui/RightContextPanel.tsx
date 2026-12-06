import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "./Button";
import { Smartphone, Wrench, X } from "./Icons";
import { useLanguage } from "../../context/LanguageContext";
import { useAppShell } from "../../context/AppShellContext";

export interface ShellStationSummary {
  totalStations: number;
  activeSessions: number;
  maintenanceCount: number;
}

interface RightContextPanelProps {
  open: boolean;
  onClose: () => void;
  summary: ShellStationSummary;
}

export function RightContextPanel({
  open,
  onClose,
  summary,
}: RightContextPanelProps) {
  const { language } = useLanguage();
  const { rightPanelOverride } = useAppShell();
  const isAr = language === "ar";

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 300, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="app-shell-context app-shell-panel hidden xl:flex flex-col shrink-0 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b app-shell-divider shrink-0">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--shell-text-muted)] truncate">
                {rightPanelOverride
                  ? rightPanelOverride.title
                  : isAr
                    ? "ملخص الصالة المباشر"
                    : "Repair Center Status"}
              </h3>
              {rightPanelOverride?.subtitle && (
                <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                  {rightPanelOverride.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="app-shell-btn p-1 rounded-lg"
              title="Close panel (])"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto shell-scroll p-4 space-y-4">
            {rightPanelOverride ? (
              rightPanelOverride.content
            ) : (
              <div className="divide-y divide-[var(--shell-border)] rounded-xl border border-[var(--shell-border)] bg-[var(--shell-elevated)]">
                <div className="space-y-3 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--shell-text-secondary)] flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-indigo-400 light:text-indigo-600" />
                      {isAr ? "الإصلاحات المفتوحة" : "Open Repairs"}
                    </span>
                    <span className="text-sm font-semibold text-indigo-400 light:text-indigo-600">
                      {summary.activeSessions}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3.5">
                  <span className="text-xs text-[var(--shell-text-secondary)] flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-amber-400" />
                    {isAr ? "معدات تحت الصيانة" : "Equipment Under Maintenance"}
                  </span>
                  <span className="text-sm font-semibold text-amber-400">
                    {summary.maintenanceCount}
                  </span>
                </div>

              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
