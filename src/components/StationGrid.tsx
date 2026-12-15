import React, { useRef, useState } from "react";
import { Archive, ArchiveRestore, LayoutGrid, List, Search, X, Wrench, Package, CheckCircle, MessageSquare } from "lucide-react";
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

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const query = searchText.trim().toLowerCase();
  const visibleSessions = showArchived ? archivedSessions : !query ? activeSessions :
    activeSessions.filter(ticket => [
      `#${ticket.id}`,
      [ticket.stationType, ticket.stationName].filter(Boolean).join(" "),
      ticket.CustomerName || ticket.customerName,
      ticket.CustomerPhoneNumber || ticket.customerPhone,
      ticket.DoneBy || ticket.staffMember,
      ticket.issue,
    ].some(value => value?.toLowerCase().includes(query)));

  function closeSearch() {
    setSearchText("");
    setSearchOpen(false);
    searchTrigger.current?.focus();
  }

  function setTicketLayout(nextView: "list" | "grid") {
    setView(nextView);
    localStorage.setItem(TICKET_VIEW_KEY, nextView);
  }

  function changeView(archived: boolean) {
    if (archived) {
      setSearchOpen(false);
      setSearchText("");
    }
    setShowArchived(archived);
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
    <section className="ticket-panel" aria-label={t(showArchived ? "archivedTickets" : "currentDevices")}>
      <div className="ticket-toolbar">
        <div className="flex gap-4">
          {([false, true] as const).map((archived) => (
            <button
              key={String(archived)}
              type="button"
              aria-pressed={showArchived === archived}
              onClick={() => changeView(archived)}
              className="ticket-tab"
            >
              {t(archived ? "archivedTickets" : "currentDevices")}
              <span>{archived ? archivedSessions.length : activeSessions.length}</span>
            </button>
          ))}
        </div>
        {!showArchived && (
          <div className="ms-auto flex min-w-0 items-center rounded border app-shell-divider focus-within:border-[var(--shell-active-accent)]">
            {searchOpen && (
              <input
                autoFocus
                type="text"
                role="searchbox"
                inputMode="search"
                aria-label={t("searchTickets")}
                placeholder={t("searchTickets")}
                value={searchText}
                onChange={event => setSearchText(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    closeSearch();
                  }
                }}
                className="app-shell-bare-input rounded w-52 min-w-0 bg-transparent ps-3 text-sm font-normal text-[var(--shell-text)] outline-none"
              />
            )}
            <button
              ref={searchTrigger}
              type="button"
              aria-expanded={searchOpen}
              aria-label={t(searchOpen ? "closeTicketSearch" : "searchTickets")}
              title={t(searchOpen ? "closeTicketSearch" : "searchTickets")}
              onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)]"
            >
              {searchOpen ? <X size={16} aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
            </button>
          </div>
        )}
        <div role="group" aria-label={t("ticketLayout")} className="inline-flex rounded-lg border app-shell-divider p-0.5">
          {([
            { mode: "list", label: "ticketListView", Icon: List },
            { mode: "grid", label: "ticketGridView", Icon: LayoutGrid },
          ] as const).map(({ mode, label, Icon }) => (
            <button
              key={mode}
              type="button"
              title={t(label)}
              aria-pressed={view === mode}
              onClick={() => setTicketLayout(mode)}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)] aria-pressed:bg-[var(--shell-active-bg)] aria-pressed:text-[var(--shell-active-text)]"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t(label)}</span>
            </button>
          ))}
        </div>
      </div>

      {archiveError && !archiveTicket && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300 light:text-red-800">
          {t("ticketArchiveError")}
        </p>
      )}

      {query && visibleSessions.length === 0 ? (
        <p role="status" className="px-4 py-12 text-center text-sm text-[var(--shell-text-secondary)]">
          {t("noMatchingTickets")}
        </p>
      ) : visibleSessions.length === 0 ? (
        <div className="text-center py-14 px-4">
          <Wrench className="w-12 h-12 text-slate-500 light:text-slate-600 mx-auto mb-2 opacity-90" />
          <p className="text-sm font-extrabold text-slate-200 light:text-slate-900">{t(showArchived ? "noArchivedTickets" : "noActiveStations")}</p>
          {!showArchived && <p className="text-xs text-slate-400 light:text-slate-600 mt-1">{t("startNewSessionPrompt")}</p>}
        </div>
      ) : (
        <ul
          role="list"
          className={isGrid
            ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4 p-4"
            : "divide-y divide-white/10 light:divide-slate-200"}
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
                : "flex cursor-pointer flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 hover:bg-[var(--shell-hover)]"}
            >
              <div className={isGrid
                ? "min-w-0 space-y-2"
                : "ticket-details"}>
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
                        className="text-start hover:underline underline-offset-2 hover:text-[var(--shell-active-text)]"
                      >
                        {[session.stationType, session.stationName].filter(Boolean).join(" ") || `#${session.id}`}
                      </button>
                    </h4>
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
                  <p>{t("cardShiftStaffLabel")} <strong className="text-[var(--shell-text-secondary)]">{session.DoneBy || "Employee"}</strong></p>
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
                : "flex max-w-full flex-wrap items-center gap-2 ms-auto"}>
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
    </section>
  );
}
