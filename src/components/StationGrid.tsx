import React, { useRef, useState } from "react";
import { Archive, ArchiveRestore, LayoutGrid, List, Wrench, Package, CheckCircle, MessageSquare } from "lucide-react";
import { DataRecord, isActiveRepair, isOpenRepair } from "../DataHandle/storage";
import CaseDetailsDialog from "./Dialog/CaseDetailsDialog";
import DetailedSessionReceipt from "./Dialog/DetailedSessionReceipt";
import AddSnackDialog from "./Dialog/AddSnackDialog";
import RepairCommentDialog from "./Dialog/RepairCommentDialog";
import Button from "./ui/Button";
import Dialog, { DialogDescription, DialogHeader, DialogTitle } from "./ui/Dialog";
import { useLanguage } from "../context/LanguageContext";

const TICKET_VIEW_KEY = "dashboardTicketView";

interface StationGridProps {
  sessions: DataRecord[];
  onRefresh: () => Promise<void>;
  onSavePayment: (id: number, paidPiastres: number) => Promise<void>;
  onArchiveChange: (id: number, archived: boolean) => Promise<void>;
  onSaveOut: (id: number, labor: number) => Promise<void>;
  onSaveComment: (id: number, comment: string) => Promise<void>;
}

export default function StationGrid({ sessions, onRefresh, onSaveOut, onArchiveChange, onSavePayment, onSaveComment }: StationGridProps) {
  const { t } = useLanguage();
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  const [detailsId, setDetailsId] = useState<number | null>(null);
  const details = sessions.find((session) => session.id === detailsId);
  const commentTrigger = useRef<HTMLButtonElement | null>(null);
  const archiveTrigger = useRef<HTMLButtonElement | null>(null);
  const [commentTicketId, setCommentTicketId] = useState<number | null>(null);
  const commentTicket = sessions.find((session) => session.id === commentTicketId);
  const [activeReceiptSession, setActiveReceiptSession] = useState<DataRecord | null>(null);
  const [snackSession, setSnackSession] = useState<DataRecord | null>(null);
  const [categoryTab, setCategoryTab] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "grid">(
    () => localStorage.getItem(TICKET_VIEW_KEY) === "grid" ? "grid" : "list"
  );
  const isGrid = view === "grid";
  const [showArchived, setShowArchived] = useState(false);
  const [archiveTicketId, setArchiveTicketId] = useState<number | null>(null);
  const archiveTicket = sessions.find((session) => session.id === archiveTicketId);
  const [pendingTicket, setPendingTicket] = useState<number | null>(null);
  const [archiveError, setArchiveError] = useState(false);

  const activeSessions = sessions.filter(isActiveRepair);
  const archivedSessions = sessions.filter((session) => session.archivedAt && isOpenRepair(session));
  const categoryCounts = new Map<string, number>();
  for (const session of activeSessions) {
    const category = session.repairCategory ?? "";
    categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
  }
  const selectedCategory = categoryTab !== null && categoryCounts.has(categoryTab) ? categoryTab : null;
  const visibleSessions = showArchived
    ? archivedSessions
    : activeSessions.filter((session) => selectedCategory === null || (session.repairCategory ?? "") === selectedCategory);

  function setTicketLayout(nextView: "list" | "grid") {
    setView(nextView);
    localStorage.setItem(TICKET_VIEW_KEY, nextView);
  }

  function changeView(archived: boolean) {
    setShowArchived(archived);
    setCategoryTab(null);
    setArchiveError(false);
  }

  function closeArchiveDialog() {
    setArchiveTicketId(null);
    setArchiveError(false);
    requestAnimationFrame(() => archiveTrigger.current?.focus());
  }

  async function changeArchiveStatus(id: number, archived: boolean) {
    if (pendingTicket !== null) return;
    setPendingTicket(id);
    setArchiveError(false);
    try {
      await onArchiveChange(id, archived);
      if (archived) setArchiveTicketId(null);
      else changeView(false);
    } catch {
      setArchiveError(true);
    } finally {
      setPendingTicket(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-900/90 p-4 rounded-2xl border border-slate-500/20 shadow-lg gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-500/20 text-slate-400 border border-slate-500/30">
            <Wrench className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white light:text-slate-900 flex items-center gap-2">
              {t(showArchived ? "archivedTickets" : "currentDevices")}
              <span className="text-xs bg-slate-500/20 light:bg-slate-100 text-slate-300 light:text-slate-800 font-bold px-2.5 py-0.5 rounded-full border border-slate-500/30 light:border-slate-300">
                {showArchived ? archivedSessions.length : activeSessions.length}
              </span>
            </h3>
            <p className="text-xs text-slate-400 light:text-slate-500">
              {t(showArchived ? "archivedTicketsSub" : "activeSessionsSub")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          {([false, true] as const).map((archived) => (
            <button
              key={String(archived)}
              type="button"
              aria-pressed={showArchived === archived}
              onClick={() => changeView(archived)}
              className="inline-flex items-center gap-1.5 rounded-lg border app-shell-divider px-3 py-2 text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)] aria-pressed:bg-[var(--shell-active-bg)] aria-pressed:text-[var(--shell-active-text)]"
            >
              {archived && <Archive className="h-4 w-4" aria-hidden="true" />}
              {t(archived ? "archivedTickets" : "currentDevices")}
              {archived && <span>({archivedSessions.length})</span>}
            </button>
          ))}
          <div role="group" aria-label={t("ticketLayout")} className="inline-flex rounded-lg border app-shell-divider p-0.5">
            {([
              { mode: "list", label: "ticketListView", Icon: List },
              { mode: "grid", label: "ticketGridView", Icon: LayoutGrid },
            ] as const).map(({ mode, label, Icon }) => (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                onClick={() => setTicketLayout(mode)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)] aria-pressed:bg-[var(--shell-active-bg)] aria-pressed:text-[var(--shell-active-text)]"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t(label)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {archiveError && !archiveTicket && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300 light:text-red-800">
          {t("ticketArchiveError")}
        </p>
      )}

      {!showArchived && categoryCounts.size > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setCategoryTab(null)}
            aria-pressed={selectedCategory === null}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
              selectedCategory === null
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900"
            }`}
          >
            <span>{t("allStationsTab")} ({activeSessions.length})</span>
          </button>
          {[...categoryCounts].map(([category, count]) => (
              <button
                key={category}
                type="button"
                onClick={() => setCategoryTab(category)}
                aria-pressed={selectedCategory === category}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                  selectedCategory === category
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900"
                }`}
              >
                <span>{category || t("uncategorizedRepair")} ({count})</span>
              </button>
          ))}
        </div>
      )}

      {visibleSessions.length === 0 ? (
        <div className="empty-station-card text-center py-10 rounded-2xl border border-white/10 dark:bg-slate-900/40 light:bg-white light:border-slate-300 light:shadow-md shadow-xs">
          <Wrench className="w-12 h-12 text-slate-500 light:text-slate-600 mx-auto mb-2 opacity-90" />
          <p className="text-sm font-extrabold text-slate-200 light:text-slate-900">{t(showArchived ? "noArchivedTickets" : "noActiveStations")}</p>
          {!showArchived && <p className="text-xs text-slate-400 light:text-slate-600 mt-1">{t("startNewSessionPrompt")}</p>}
        </div>
      ) : (
        <ul
          role="list"
          className={isGrid
            ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4"
            : "divide-y divide-white/10 rounded-2xl border app-shell-divider bg-slate-900 light:divide-slate-200 light:bg-white"}
        >
          {visibleSessions.map((session) => (
            <li
              key={session.id}
              onClick={(event) => {
                if (event.target instanceof Element && !event.target.closest("button")) {
                  setDetailsId(session.id);
                }
              }}
              className={isGrid
                ? "flex min-w-0 cursor-pointer flex-col justify-between gap-3 rounded-2xl border app-shell-divider bg-slate-900 px-4 py-3 light:bg-white"
                : "flex cursor-pointer flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3"}
            >
              <div className={isGrid
                ? "min-w-0 space-y-2"
                : "flex min-w-0 flex-[1_1_28rem] flex-wrap items-start gap-x-5 gap-y-2"}>
                <div className="flex min-w-0 flex-[1_1_10rem] items-start gap-2">
                  <span className="shrink-0 rounded-md bg-slate-800 px-2 py-1 text-xs font-bold text-white light:bg-slate-100 light:text-slate-900">
                    #{session.id}
                  </span>
                  <div className="min-w-0">
                    <h4 className="break-words text-sm font-bold text-white light:text-slate-900">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={`${t("caseDetails")} #${session.id}`}
                        onClick={() => setDetailsId(session.id)}
                        className="text-start underline decoration-[var(--shell-active-accent)] underline-offset-2 hover:text-[var(--shell-active-text)]"
                      >
                        {[session.stationType, session.stationName].filter(Boolean).join(" ") || `#${session.id}`}
                      </button>
                    </h4>
                    {session.repairCategory && (
                      <p className="break-words text-xs text-slate-400 light:text-slate-500">{session.repairCategory}</p>
                    )}
                    <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      showArchived
                        ? "border-amber-500/30 bg-amber-500/15 text-amber-300 light:text-amber-900"
                        : "border-blue-500/30 bg-blue-500/20 text-blue-300 light:text-blue-700"
                    }`}>
                      {t(showArchived ? "waitingForParts" : "activeSessionBadge")}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-[1_1_9rem] space-y-1 break-words text-xs text-slate-400 light:text-slate-600">
                  <p>{t("cardCustomerLabel")} <strong className="text-white light:text-slate-900">{session.CustomerName}</strong></p>
                  <p>{t("cardShiftStaffLabel")} <strong className="text-blue-400 light:text-blue-700">{session.DoneBy || "Employee"}</strong></p>
                </div>

                {session.issue && (
                  <p className="min-w-0 flex-[2_1_9rem] break-words text-xs text-[var(--shell-text-secondary)]">
                    <span className="font-semibold">{t("colIssue")}</span>
                    <span className="block">{session.issue}</span>
                  </p>
                )}
              </div>

              <div className={isGrid
                ? "flex flex-wrap items-center gap-2 border-t app-shell-divider pt-3"
                : "flex max-w-full flex-wrap items-center gap-2"}>
                {!showArchived && (
                  <>
                    {isAdmin && <button
                      type="button"
                      onClick={() => setSnackSession(session)}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-500/20 px-2.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500 hover:text-black light:border-amber-300 light:bg-amber-100 light:text-amber-900"
                    >
                      <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t("addSnacksBtn")}
                    </button>}
                    <Button type="button" size="mini" variant="success" onClick={() => setActiveReceiptSession(session)} className="h-9">
                      <CheckCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t("checkout")}
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="mini"
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    commentTrigger.current = event.currentTarget;
                    setCommentTicketId(session.id);
                  }}
                  className="h-9"
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {t("repairComment")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="mini"
                  aria-haspopup={showArchived ? undefined : "dialog"}
                  disabled={pendingTicket !== null}
                  onClick={(event) => {
                    if (showArchived) {
                      void changeArchiveStatus(session.id, false);
                    } else {
                      archiveTrigger.current = event.currentTarget;
                      setArchiveError(false);
                      setArchiveTicketId(session.id);
                    }
                  }}
                  className="h-9"
                >
                  {showArchived
                    ? <ArchiveRestore className="h-4 w-4 shrink-0" aria-hidden="true" />
                    : <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {pendingTicket === session.id ? t("updatingTicket") : t(showArchived ? "returnTicket" : "archiveTicket")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {details && (
        <CaseDetailsDialog
          key={details.id}
          session={details}
          onClose={() => setDetailsId(null)}
          onSavePayment={onSavePayment}
        />
      )}

      {isAdmin && snackSession && (
        <AddSnackDialog
          open={!!snackSession}
          onOpenChange={(op) => !op && setSnackSession(null)}
          session={snackSession}
          onOrdersUpdated={onRefresh}
        />
      )}

      {commentTicket && (
        <RepairCommentDialog
          key={commentTicket.id}
          comment={commentTicket.notes?.trim() || commentTicket.Notes?.trim() || ""}
          onClose={() => {
            setCommentTicketId(null);
            requestAnimationFrame(() => commentTrigger.current?.focus());
          }}
          onSave={(comment) => onSaveComment(commentTicket.id, comment)}
        />
      )}

      {archiveTicket && (
        <Dialog
          open
          onOpenChange={(open) => !open && pendingTicket === null && closeArchiveDialog()}
          ariaLabel={t("confirmArchiveTicket")}
        >
          <DialogHeader>
            <DialogTitle>{t("confirmArchiveTicket")}</DialogTitle>
            <DialogDescription>{t("confirmArchiveTicketDescription")}</DialogDescription>
          </DialogHeader>
          <p className="mb-4 break-words text-sm font-semibold">
            #{archiveTicket.id} · {[archiveTicket.stationType, archiveTicket.stationName].filter(Boolean).join(" ")}
          </p>
          {archiveError && <p role="alert" className="mb-4 text-sm text-red-400 light:text-red-700">{t("ticketArchiveError")}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" autoFocus disabled={pendingTicket !== null} onClick={closeArchiveDialog}>
              {t("cancel")}
            </Button>
            <Button type="button" disabled={pendingTicket !== null} onClick={() => void changeArchiveStatus(archiveTicket.id, true)}>
              {t(pendingTicket === null ? "archiveTicket" : "updatingTicket")}
            </Button>
          </div>
        </Dialog>
      )}

      {activeReceiptSession && (
        <DetailedSessionReceipt
          open={!!activeReceiptSession}
          onOpenChange={(op) => !op && setActiveReceiptSession(null)}
          session={activeReceiptSession}
          onCheckout={async (id, labor) => {
            await onSaveOut(id, labor);
            setActiveReceiptSession(null);
          }}
        />
      )}
    </div>
  );
}
