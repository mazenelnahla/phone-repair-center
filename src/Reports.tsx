import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { format, isValid } from "date-fns";
import {
  Calendar,
  CalendarRange,
  Clock,
  Smartphone,
  MessageCircle,
  Search as SearchIcon,
  Trash2,
  User,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Filter,
  X,
} from "lucide-react";
import {
  DataRecord,
  deleteRecord,
  fetchMaintenanceLogs,
  load,
  isActiveRepair,
  isOpenRepair,
  MaintenanceLog,
  updateRecord,
} from "./DataHandle/storage";
import { useLanguage } from "./context/LanguageContext";
import Input from "./components/ui/Input";
import Button from "./components/ui/Button";
import DataGrid, { type DataGridColumn } from "./components/ui/DataGrid";
import DeleteDialog from "./components/Dialog/DeleteDialog";
import DataEntryDialog from "./components/Dialog/DataEntryDialog";
import DetailedSessionReceipt from "./components/Dialog/DetailedSessionReceipt";
import { formatWholeNumber } from "./lib/payment";

type RecordItem = DataRecord;

function parsePrice(priceStr: string | number | undefined): number {
  if (priceStr == null) return 0;
  if (typeof priceStr === "number") return priceStr;
  const cleaned = String(priceStr).replace(/[^0-9.-]+/g, "");
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

function getSessionDate(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return isValid(date) ? format(date, "yyyy-MM-dd") : "";
}

function getStartDate(record: RecordItem): string {
  return getSessionDate(record.startTime || record.Date_in);
}

function getEndDate(record: RecordItem): string {
  return getSessionDate(record.endTime || record.Date_out);
}

export default function Reports() {
  const { t, language } = useLanguage();
  const isAr = language === "ar";

  const [records, setRecords] = useState<RecordItem[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);

  // Shared filter controls
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);

  // Search & table state
  const [query, setQuery] = useState("");
  const [showTodayOnly, setShowTodayOnly] = useState(false);
  const [showMissingOut, setShowMissingOut] = useState(false);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;

  // Dialog states
  const [receiptRecord, setReceiptRecord] = useState<RecordItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RecordItem | null>(null);
  const [dataEntryOpen, setDataEntryOpen] = useState(false);

  const refreshData = useCallback(async () => {
    try {
      const [data, mLogs] = await Promise.all([load(), fetchMaintenanceLogs()]);
      setRecords(data || []);
      setMaintenanceLogs(mLogs || []);
    } catch (err) {
      console.error("Failed to load reports data:", err);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  async function saveReceiptComment(id: number, notes: string) {
    const changes = { notes, Notes: notes };
    if (!(await updateRecord(id, changes))) throw new Error("Could not save the receipt details.");
    setReceiptRecord((record) => record?.id === id ? { ...record, ...changes } : record);
    setRecords((current) => current.map((record) => record.id === id ? { ...record, ...changes } : record));
  }

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  // Available months dropdown options
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>([currentMonth]);
    records.forEach((r) => {
      const startMonth = getStartDate(r).slice(0, 7);
      const endMonth = getEndDate(r).slice(0, 7);
      if (startMonth) monthsSet.add(startMonth);
      if (endMonth) monthsSet.add(endMonth);
    });
    return Array.from(monthsSet).sort().reverse();
  }, [records, currentMonth]);

  // Scope records by selectedMonth ("ALL" means all records)
  const periodRecords = useMemo(() => {
    if (selectedMonth === "ALL") return records.filter((record) => Boolean(getEndDate(record)));
    return records.filter((r) => getEndDate(r).slice(0, 7) === selectedMonth);
  }, [records, selectedMonth]);

  const todayRecords = useMemo(
    () => records.filter((r) => getEndDate(r) === todayStr),
    [records, todayStr],
  );

  // Revenues & Maintenance Expenses
  const todayGross = useMemo(
    () => todayRecords.reduce((acc, r) => acc + parsePrice(r.MaintinancePrice), 0),
    [todayRecords],
  );
  const periodGross = useMemo(
    () => periodRecords.reduce((acc, r) => acc + parsePrice(r.MaintinancePrice), 0),
    [periodRecords],
  );

  const todayExpense = useMemo(
    () =>
      maintenanceLogs
        .filter((m) => m.createdAt && m.createdAt.substring(0, 10) === todayStr)
        .reduce((acc, m) => acc + (m.cost || 0), 0),
    [maintenanceLogs, todayStr],
  );
  const periodExpense = useMemo(
    () =>
      maintenanceLogs
        .filter((m) =>
          selectedMonth === "ALL"
            ? true
            : m.createdAt && m.createdAt.substring(0, 7) === selectedMonth,
        )
        .reduce((acc, m) => acc + (m.cost || 0), 0),
    [maintenanceLogs, selectedMonth],
  );

  const netToday = todayGross - todayExpense;
  const netPeriod = periodGross - periodExpense;

  // Today overrides the month for History while the toggle is active.
  const filteredRecords = useMemo(() => {
    const arr = records
      .filter((r) => {
        const startDate = getStartDate(r);
        if (showTodayOnly) return startDate === todayStr;
        return selectedMonth === "ALL" || startDate.slice(0, 7) === selectedMonth;
      })
      .filter((r) =>
        showMissingOut ? !r.Date_out || r.Date_out.toString().trim() === "" : true,
      )
      .filter((r) => includesAllFields(r, query, isAr))
      .slice();

    arr.sort((a, b) => {
      const dateA = a.Date_in || a.startTime;
      const dateB = b.Date_in || b.startTime;
      const da = dateA ? new Date(dateA).getTime() : 0;
      const db = dateB ? new Date(dateB).getTime() : 0;
      return db - da;
    });
    return arr;
  }, [records, selectedMonth, showTodayOnly, todayStr, showMissingOut, query, isAr]);

  // Staff / technician breakdown
  const techBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number }>();
    periodRecords.forEach((r) => {
      const tech = getShiftStaff(r) || "Unassigned";
      const price = parsePrice(r.MaintinancePrice);
      if (!map.has(tech)) map.set(tech, { name: tech, total: 0, count: 0 });
      const entry = map.get(tech)!;
      entry.total += price;
      entry.count += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [periodRecords]);

  async function confirmDeleteRecordAction() {
    if (!confirmDelete) return;
    try {
      await deleteRecord(confirmDelete.id);
      await refreshData();
      setConfirmDelete(null);
    } catch (err) {
      console.warn("[confirmDeleteRecordAction] failed", err);
    }
  }

  return (
    <div className="flex h-full flex-col gap-3 sm:gap-5 print:block print:h-auto">
      {/* Unified Header & Controls */}
      <div className="flex shrink-0 flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 light:border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white light:text-slate-900 tracking-tight">
            {isAr ? "المالية والأرشيف" : "Finance & History"}
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-500">
            {isAr
              ? "ملخص الأرباح المالية وسجل الجلسات الكامل في شاشة واحدة"
              : "Unified financial summary, daily breakdown, and searchable repair history"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month Filter */}
          <div className="flex items-center gap-2 bg-slate-800/80 light:bg-transparent px-3 py-1.5 rounded-xl border border-white/10 light:border-slate-300">
            <CalendarRange className="w-4 h-4 text-slate-400 light:text-slate-600" />
            <select
              aria-label={isAr ? "تصفية حسب الشهر" : "Filter by month"}
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setShowTodayOnly(false);
                setPage(0);
              }}
              className="app-shell-bare-input bg-transparent text-white light:text-slate-900 text-xs sm:text-sm font-semibold border-none outline-none cursor-pointer focus:ring-0"
            >
              <option value="ALL" className="bg-slate-900 light:bg-white text-white light:text-slate-900">
                {isAr ? "كل الشهور" : "All Months"}
              </option>
              {availableMonths.map((m) => (
                <option key={m} value={m} className="bg-slate-900 light:bg-white text-white light:text-slate-900">
                  {m}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            size="mini"
            variant={showTodayOnly ? "primary" : "outline"}
            aria-pressed={showTodayOnly}
            onClick={() => {
              setShowTodayOnly((value) => !value);
              setPage(0);
            }}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {isAr ? "اليوم" : "Today"}
          </Button>
        </div>
      </div>

      {/* Financial KPI Cards */}
      <div className="grid shrink-0 grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {/* Today */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900 light:bg-white border border-slate-500/30 light:border-slate-300 p-3 sm:p-5"
        >
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 light:text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {t("todaysNetProfit")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-500/20 light:bg-slate-100 text-slate-300 light:text-slate-800">
              {todayStr}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 my-1.5">
            EGP {formatWholeNumber(netToday)}
          </div>
          <div className="text-[11px] text-slate-400 light:text-slate-600 space-y-1 pt-2 border-t border-white/10 light:border-slate-200">
            <div className="flex justify-between">
              <span>{t("grossRevenue")}</span>
              <span className="font-semibold text-slate-200 light:text-slate-900">EGP {formatWholeNumber(todayGross)}</span>
            </div>
            {todayExpense > 0 && (
              <div className="flex justify-between text-red-400 light:text-red-600">
                <span>{t("equipmentRepairs")}</span>
                <span className="font-semibold">- EGP {formatWholeNumber(todayExpense)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-300 light:text-slate-700 font-semibold">
              <span>{t("completedSessionsCount")}</span>
              <span>{todayRecords.length} {t("sessionsCount")}</span>
            </div>
          </div>
        </motion.div>

        {/* Selected Period */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900 light:bg-white border border-white/15 light:border-slate-300 p-3 sm:p-5"
        >
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 light:text-amber-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> {t("monthNetProfit")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 light:bg-amber-100 text-amber-300 light:text-amber-800">
              {selectedMonth === "ALL" ? (isAr ? "الكل" : "All") : selectedMonth}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 my-1.5">
            EGP {formatWholeNumber(netPeriod)}
          </div>
          <div className="text-[11px] text-slate-400 light:text-slate-600 space-y-1 pt-2 border-t border-white/10 light:border-slate-200">
            <div className="flex justify-between">
              <span>{t("grossRevenue")}</span>
              <span className="font-semibold text-slate-200 light:text-slate-900">EGP {formatWholeNumber(periodGross)}</span>
            </div>
            {periodExpense > 0 && (
              <div className="flex justify-between text-red-400 light:text-red-600">
                <span>{t("equipmentRepairs")}</span>
                <span className="font-semibold">- EGP {formatWholeNumber(periodExpense)}</span>
              </div>
            )}
            <div className="flex justify-between text-amber-300 light:text-amber-700 font-semibold">
              <span>{t("completedSessionsCount")}</span>
              <span>{periodRecords.length} {t("sessionsCount")}</span>
            </div>
          </div>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="col-span-2 min-w-0 rounded-2xl border border-white/15 bg-slate-900 p-3 light:border-slate-300 light:bg-white sm:p-5 xl:col-span-1"
        >
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-400 light:text-indigo-700">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            {t("techProfitTitle")}
          </h2>
          <p className="mt-1 text-[11px] text-slate-400 light:text-slate-600">
            {t("revenueContribPerTech")}
          </p>

          {techBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 light:text-slate-600">
              {t("noTechDataMonth")}
            </p>
          ) : (
            <ol className="mt-2 max-h-44 divide-y divide-white/10 overflow-y-auto shell-scroll border-t border-white/10 light:divide-slate-200 light:border-slate-200">
              {techBreakdown.map((tech, idx) => {
                const percent = periodGross > 0 ? (tech.total / periodGross) * 100 : 0;
                return (
                  <li key={tech.name} className="flex min-w-0 items-center gap-2 py-1 pe-1 text-xs">
                    <span className="shrink-0 text-[10px] font-semibold tabular-nums text-slate-400 light:text-slate-600">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-white light:text-slate-900" title={tech.name}>
                        {tech.name}
                      </span>
                      <span className="block text-[10px] leading-tight text-slate-400 light:text-slate-600">
                        {tech.count} {t("sessionsCount")} · {formatWholeNumber(percent)}%
                      </span>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-indigo-400 light:text-indigo-700">
                      EGP {formatWholeNumber(tech.total)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </motion.section>
      </div>

      {/* Session History */}
      <div className="flex min-h-56 min-w-0 flex-1 flex-col gap-3 rounded-2xl bg-slate-900/90 light:bg-white border border-white/10 light:border-slate-300 p-3 sm:min-h-44 sm:gap-4 sm:p-5 print:block">
        <div className="flex shrink-0 flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 light:border-slate-200 pb-4">
          <div className="relative flex-1 max-w-sm">
            <Input
              className="w-full h-10 text-sm pl-9"
              placeholder={t("searchPlaceholder")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
            <SearchIcon className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setShowMissingOut((s) => !s);
                setPage(0);
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                showMissingOut
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-slate-800/80 light:bg-slate-100 text-slate-200 light:text-slate-800 border-white/10 light:border-slate-300 hover:bg-slate-700/80"
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span>{t("underMaintenance")}</span>
            </button>

            <span className="text-xs font-semibold text-slate-400 light:text-slate-600">
              {t("showingRecords")}{" "}
              <span className="text-white light:text-slate-900 font-bold">{filteredRecords.length}</span>{" "}
              {t("records")}
            </span>
          </div>
        </div>

        <PrintTable
          filtered={filteredRecords}
          page={page}
          setPage={setPage}
          PAGE_SIZE={PAGE_SIZE}
          handleDeleteRecord={setConfirmDelete}
          onRowClick={setReceiptRecord}
        />
      </div>

      {/* Shared Dialogs */}
      <DetailedSessionReceipt
        session={receiptRecord}
        open={!!receiptRecord}
        onOpenChange={(open) => !open && setReceiptRecord(null)}
        onSaveComment={saveReceiptComment}
      />

      <DeleteDialog
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        setItems={setRecords}
        handleDeleteRecord={setConfirmDelete}
        confirmDeleteRecordAction={confirmDeleteRecordAction}
        setConfirmDelete={setConfirmDelete}
        confirmDelete={confirmDelete}
        Button={Button}
        Trash2={Trash2}
      />

      <DataEntryDialog
        open={dataEntryOpen}
        onOpenChange={setDataEntryOpen}
        onSuccess={refreshData}
      />
    </div>
  );
}


const FIELD_ORDER: (keyof RecordItem)[] = [
  "id",
  "Date_in",
  "CustomerName",
  "CustomerPhoneNumber",
  "Device_Type",
  "VendorName",
  "ModelName",
  "issue",
  "MaintinancePrice",
  "Date_out",
  "DoneBy",
  "Notes",
];

function normalize(val: unknown): string {
  if (val == null) return "";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return val;
  if (val instanceof Date) return val.toISOString();
  return JSON.stringify(val);
}
function getShiftStaff(record: RecordItem) {
  return record.staffMember?.trim() || record.DoneBy?.trim() || "";
}

function getCustomerPhone(record: RecordItem) {
  return String(record.customerPhone || record.CustomerPhoneNumber || "").trim();
}

function getEgyptianMobile(phone: string) {
  const compact = phone.replace(/[\s().-]/g, "");
  const match = /^(?:(?:\+20|0020|20)0?|0)?(1\d{9})$/.exec(compact);
  return match ? `+20${match[1]}` : "";
}

function getHistoryNotes(record: RecordItem, isAr: boolean) {
  const sessionNotes = record.sessionNotes || record.issue || "";
  const notes = record.notes || record.Notes || "";
  const sessionText = sessionNotes;
  const extraText = isAr
    ? notes.replace(/^Overdue by (\d+) mins\. Penalty: (\d+) EGP\./, "تأخير $1 دقيقة. الغرامة: $2 ج.م.")
    : notes;
  return [sessionText, extraText].filter(Boolean).join(" · ");
}

export function includesAllFields(item: RecordItem, q: string, isAr = false) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const blob = [
    ...FIELD_ORDER.map((k) => normalize(item[k])),
    item.customerName,
    getShiftStaff(item),
    getCustomerPhone(item),
    getEgyptianMobile(getCustomerPhone(item)),
    item.sessionNotes,
    item.notes,
    getHistoryNotes(item, isAr),
  ]
    .join(" | ")
    .toLowerCase();
  return blob.includes(needle);
}

function formatTime12h(time: string) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const ampm = hours >= 12 ? "PM" : "AM";
  const h = hours % 12 || 12;
  return `${h}:${minutes.toString().padStart(2, "0")} ${ampm}`;
}

function formatCompactDateTime(dateStr: string | undefined) {
  if (!dateStr || dateStr.trim() === "") return { date: "—", time: "" };
  const str = dateStr.trim();

  // If string contains ISO timestamp format "2026-07-28T16:16:25" or space
  if (str.includes("T") || str.includes(" ")) {
    const parts = str.split(/[T ]/);
    const datePart = parts[0];
    const timePart = parts[1] ? parts[1].substring(0, 5) : "";
    return {
      date: datePart,
      time: timePart ? formatTime12h(timePart) : "",
    };
  }

  return { date: str, time: "" };
}

interface PrintTableProps {
  filtered: RecordItem[];
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  PAGE_SIZE: number;
  setOut?: (record: RecordItem | null) => void;
  setEditing?: (record: RecordItem | null) => void;
  handleDeleteRecord: (s: RecordItem) => void;
  onRowClick?: (r: RecordItem) => void;
}

export function PrintTable({
  filtered,
  page,
  setPage,
  PAGE_SIZE,
  handleDeleteRecord,
  onRowClick,
}: PrintTableProps) {
  const { t, language } = useLanguage();

  const columns: DataGridColumn<RecordItem>[] = useMemo(
    () => [
      {
        key: "index",
        header: "#",
        headerLabel: "#",
        width: "56px",
        minWidth: 56,
        sortable: false,
        filterable: false,
        hideable: false,
        render: (_r, idx) => (
          <span className="font-bold text-slate-400 light:text-slate-600 tabular-nums">
            {idx + 1}
          </span>
        ),
      },
      {
        key: "dateIn",
        header: language === "ar" ? "البدء" : "Start",
        width: "110px",
        accessor: (r) => r.Date_in || "",
        render: (r) => {
          const { date, time } = formatCompactDateTime(r.Date_in);
          return (
            <div className="flex flex-col text-xs leading-tight">
              <span className="font-semibold text-slate-200 light:text-slate-900">
                {date}
              </span>
              {time && (
                <span className="text-[11px] font-mono text-slate-400 light:text-slate-600">
                  {time}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "customer",
        header: language === "ar" ? "العميل" : "Customer",
        minWidth: 140,
        flex: 1.25,
        accessor: (r) => r.customerName || r.CustomerName || "",
        render: (r) => (
          <span className="font-semibold text-white light:text-slate-900 truncate block">
            {r.customerName || r.CustomerName || "—"}
          </span>
        ),
      },
      {
        key: "customerPhone",
        header: language === "ar" ? "الهاتف" : "Phone",
        minWidth: 168,
        accessor: (r) => getEgyptianMobile(getCustomerPhone(r)) || getCustomerPhone(r),
        render: (r) => {
          const savedPhone = getCustomerPhone(r);
          const phone = getEgyptianMobile(savedPhone);
          const label = language === "ar" ? "فتح واتساب" : "Open WhatsApp";
          return (
            <div className="flex flex-col items-start gap-1">
              <span dir="ltr" className="whitespace-nowrap tabular-nums">
                {phone || savedPhone || "—"}
              </span>
              <div className="no-print max-w-full" onClick={(event) => event.stopPropagation()}>
                {phone ? (
                  <Button asChild size="mini" variant="success" className="h-auto min-h-8 max-w-full gap-1 whitespace-normal px-2 py-1 text-start leading-tight">
                    <a className="primary" href={`https://wa.me/${phone.slice(1)}`} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                    </a>
                  </Button>
                ) : (
                  <span className="text-xs text-[var(--shell-text-muted)]">
                    {language === "ar" ? "رقم غير متاح لواتساب" : "No WhatsApp number"}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: "customerNotes",
        header: language === "ar" ? "الملاحظات" : "Notes",
        minWidth: 180,
        accessor: (r) => getHistoryNotes(r, language === "ar"),
        render: (r) => (
          <div className="whitespace-normal break-words text-xs">
            {getHistoryNotes(r, language === "ar") || "—"}
          </div>
        ),
      },
      {
        key: "station",
        header: language === "ar" ? "الجهاز" : "Device",
        minWidth: 120,
        flex: 1,
        accessor: (r) => r.VendorName || "",
        render: (r) => (
          <span className="font-medium text-slate-300 light:text-slate-700 truncate block">
            {r.VendorName || "—"}
          </span>
        ),
      },
      {
        key: "shiftStaff",
        header: language === "ar" ? "موظف الوردية" : "Shift Staff",
        minWidth: 120,
        accessor: getShiftStaff,
        render: (r) => {
          const staff = getShiftStaff(r);
          return <span className="block truncate" title={staff}>{staff || "—"}</span>;
        },
      },
      {
        key: "total",
        header: language === "ar" ? "الإجمالي" : "Total",
        minWidth: 110,
        flex: 0.9,
        accessor: (r) => parsePrice(r.MaintinancePrice),
        filterFn: (r, filterText) => {
          const price = r.MaintinancePrice || "";
          const query = filterText.toLowerCase();
          return String(price).toLowerCase().includes(query)
            || Boolean(price && formatWholeNumber(parsePrice(price)).includes(query));
        },
        render: (r) => (
          <span className="font-extrabold text-indigo-400 light:text-indigo-600 tabular-nums whitespace-nowrap">
            {r.MaintinancePrice ? `EGP ${formatWholeNumber(parsePrice(r.MaintinancePrice))}` : "—"}
          </span>
        ),
      },
      {
        key: "dateOut",
        header: language === "ar" ? "الانتهاء" : "End",
        width: "104px",
        accessor: (r) => r.Date_out || "",
        filterOptions: [
          { value: "all", label: "All" },
          { value: "active", label: t("activeBadgeText") },
          { value: "archived", label: t("waitingForParts") },
          { value: "completed", label: "Done" },
        ],
        defaultFilterOption: "all",
        filterFn: (r, filterText, optVal) => {
          const isMissing = isOpenRepair(r);
          if (optVal === "active" && !isActiveRepair(r)) return false;
          if (optVal === "archived" && !(isMissing && r.archivedAt)) return false;
          if (optVal === "completed" && isMissing) return false;
          if (filterText) {
            const outText = isMissing ? (r.archivedAt ? t("waitingForParts") : "open repair") : String(r.Date_out);
            if (!outText.toLowerCase().includes(filterText.toLowerCase())) return false;
          }
          return true;
        },
        render: (r) => {
          if (isOpenRepair(r)) {
            return (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {t(r.archivedAt ? "waitingForParts" : "activeBadgeText")}
              </span>
            );
          }
          const { date, time } = formatCompactDateTime(r.Date_out);
          return (
            <div className="flex flex-col text-xs leading-tight">
              <span className="font-semibold text-slate-200 light:text-slate-900">
                {date}
              </span>
              {time && (
                <span className="text-[11px] font-mono text-indigo-400 light:text-indigo-600">
                  {time}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "actions",
        header: t("colActions"),
        headerLabel: t("colActions"),
        width: "84px",
        minWidth: 84,
        align: "center",
        sortable: false,
        filterable: false,
        hideable: false,
        noPrint: true,
        render: (r) => (
          <div
            className="flex items-center gap-1.5 justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              size="sm"
              variant="destructive"
              className="h-8 px-2 bg-red-600/80 hover:bg-red-600 rounded-lg"
              onClick={() => handleDeleteRecord(r)}
              title={t("delete")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [t, language, handleDeleteRecord]
  );

  return (
    <DataGrid
      data={filtered}
      columns={columns}
      rowKey={(r) => r.id}
      page={page}
      onPageChange={setPage}
      defaultPageSize={PAGE_SIZE}
      searchable={false}
      className="flex min-h-0 flex-1 flex-col print:block"
      viewportClassName="min-h-0 max-h-none flex-1 overscroll-contain"
      viewportLabel={language === "ar" ? "سجل الإصلاحات" : "Repair history"}
      defaultDensity="compact"
      onRowClick={onRowClick}
      printId="print-area"
      printHeader={(rows) => {
        const totalProfit = rows.reduce(
          (acc, r) => acc + parsePrice(r.MaintinancePrice),
          0
        );
        return (
          <div className="mb-2 hidden print:flex print:justify-between print:items-center p-2">
            <div className="text-base font-bold text-slate-900">
              Repair History ({rows.length} items)
            </div>
            <div className="text-xs text-slate-700">
              Total Revenue:{" "}
              <span className="font-bold text-slate-700">
                EGP {formatWholeNumber(totalProfit)}
              </span>
            </div>
          </div>
        );
      }}
      rowClassName={(r) => {
        const isMissingDateOut = !r.Date_out || r.Date_out.toString().trim() === "";
        return isMissingDateOut
          ? "bg-amber-950/40 light:bg-amber-100/90 text-white light:text-slate-900 border-s-4 border-s-amber-500"
          : "hover:bg-[var(--shell-hover)] text-[var(--shell-text)]";
      }}
      emptyMessage="No repair tickets found matching current query or filters."
    />
  );
}
