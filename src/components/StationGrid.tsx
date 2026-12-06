import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Smartphone, Package, CheckCircle } from "lucide-react";
import { DataRecord, savePickupDraft } from "../DataHandle/storage";
import DetailedSessionReceipt from "./Dialog/DetailedSessionReceipt";
import AddSnackDialog from "./Dialog/AddSnackDialog";
import { useLanguage } from "../context/LanguageContext";

interface StationGridProps {
  sessions: DataRecord[];
  onRefresh: () => Promise<void>;
  onSaveOut: (id: number, labor: number, repairService: string, repairComment: string) => Promise<void>;
}

export default function StationGrid({ sessions, onRefresh, onSaveOut }: StationGridProps) {
  const { t } = useLanguage();
  const [activeReceiptSession, setActiveReceiptSession] = useState<DataRecord | null>(null);
  const [snackSession, setSnackSession] = useState<DataRecord | null>(null);
  const [categoryTab, setCategoryTab] = useState<string>("ALL");

  // Filter only ongoing active sessions (where Date_out is empty)
  const activeSessions = sessions.filter((s) => !s.Date_out || s.Date_out.trim() === "");

  // Dynamically extract unique station categories from active sessions
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    activeSessions.forEach((s) => {
      if (s.Device_Type && s.Device_Type.trim()) {
        set.add(s.Device_Type.trim());
      }
    });
    return Array.from(set);
  }, [activeSessions]);

  const filteredSessions = useMemo(() => {
    if (categoryTab === "ALL") return activeSessions;
    return activeSessions.filter((s) => (s.Device_Type || "").trim() === categoryTab);
  }, [activeSessions, categoryTab]);

  return (
    <div className="space-y-4">
      {/* Station Grid Header with Category Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-900/90 p-4 rounded-2xl border border-slate-500/20 shadow-lg gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-500/20 text-slate-400 border border-slate-500/30">
            <Smartphone className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white light:text-slate-900 flex items-center gap-2">
              {t("activeGamingSessions")}
              <span className="text-xs bg-slate-500/20 light:bg-slate-100 text-slate-300 light:text-slate-800 font-bold px-2.5 py-0.5 rounded-full border border-slate-500/30 light:border-slate-300">
                {activeSessions.length} {t("activeBadgeText")}
              </span>
            </h3>
            <p className="text-xs text-slate-400 light:text-slate-500">
              {t("activeSessionsSub")}
            </p>
          </div>
        </div>

        {/* Category Tabs: All + Dynamic station categories */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-950 light:bg-slate-100 p-1 rounded-xl border border-white/10 light:border-slate-300 text-xs font-bold">
          <button
            onClick={() => setCategoryTab("ALL")}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
              categoryTab === "ALL"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900"
            }`}
          >
            <span>{t("allStationsTab")} ({activeSessions.length})</span>
          </button>
          {availableCategories.map((catName: string) => {
            const count = activeSessions.filter((s) => (s.Device_Type || "").trim() === catName).length;
            return (
              <button
                key={catName}
                onClick={() => setCategoryTab(catName)}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                  categoryTab === catName
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>{catName} ({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredSessions.length === 0 ? (
        <div className="empty-station-card text-center py-10 rounded-2xl border border-white/10 dark:bg-slate-900/40 light:bg-white light:border-slate-300 light:shadow-md shadow-xs">
          <Smartphone className="w-12 h-12 text-slate-500 light:text-slate-600 mx-auto mb-2 opacity-90" />
          <p className="text-sm font-extrabold text-slate-200 light:text-slate-900">{t("noActiveStations")}</p>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-1">{t("startNewSessionPrompt")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSessions.map((session: DataRecord) => {
            return (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-4 rounded-2xl border bg-slate-900 light:bg-white border-white/10 light:border-slate-300 hover:border-blue-500/40 transition-all space-y-3 relative overflow-hidden flex flex-col justify-between shadow-md`}
              >
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 light:border-slate-200 pb-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 light:bg-slate-100 border border-white/10 light:border-slate-300 flex items-center justify-center text-white light:text-slate-900 font-extrabold text-xs shadow-xs">
                        #{session.id}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white light:text-slate-900 leading-tight">{session.Device_Type}</h4>
                        <span className="text-[11px] text-slate-400 light:text-slate-500">{session.VendorName}</span>
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border bg-blue-500/20 text-blue-300 light:text-blue-700 border-blue-500/30`}>
                      {t("activeSessionBadge")}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-300 light:text-slate-700">
                      <span>{t("cardCustomerLabel")}</span>
                      <strong className="text-white light:text-slate-900">{session.CustomerName}</strong>
                    </div>
                    <div className="flex justify-between text-slate-400 light:text-slate-500 text-[11px]">
                      <span>{t("cardShiftStaffLabel")}</span>
                      <strong className="text-blue-400 light:text-blue-700">{session.DoneBy || "Employee"}</strong>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border app-shell-divider bg-[var(--shell-workspace)] p-3 text-sm">
                    <p className="break-words text-xs text-[var(--shell-text-muted)]">{session.issue}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/5 flex gap-2">
                  <button
                    onClick={() => setSnackSession(session)}
                    className="w-1/2 h-9 bg-amber-500/20 light:bg-amber-100 hover:bg-amber-500 text-amber-300 light:text-amber-900 hover:text-black border border-amber-500/30 light:border-amber-300 font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1 transition-all"
                  >
                    <Package className="w-3.5 h-3.5" />
                    {t("addSnacksBtn")}
                  </button>
                  <button
                    onClick={() => setActiveReceiptSession(session)}
                    className="w-1/2 h-9 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1 transition-all"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    {t("checkout")}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {snackSession && (
        <AddSnackDialog
          open={!!snackSession}
          onOpenChange={(op) => !op && setSnackSession(null)}
          session={snackSession}
          onOrdersUpdated={onRefresh}
        />
      )}

      {activeReceiptSession && (
        <DetailedSessionReceipt
          open={!!activeReceiptSession}
          onOpenChange={(op) => !op && setActiveReceiptSession(null)}
          session={activeReceiptSession}
          onSaveDraft={async (id, labor, repairService, repairComment) => {
            const draft = await savePickupDraft(id, labor, repairService, repairComment);
            setActiveReceiptSession((current) => current?.id === id ? draft : current);
            await onRefresh();
          }}
          onCheckout={async (id, labor, repairService, repairComment) => {
            await onSaveOut(id, labor, repairService, repairComment);
            setActiveReceiptSession(null);
          }}
        />
      )}
    </div>
  );
}
