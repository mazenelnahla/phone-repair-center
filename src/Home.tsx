import React, { useEffect, useState } from "react";
import { Wrench, Timer, CheckCircle2, Wallet, AlertTriangle, Package } from "lucide-react";
import { Link } from "react-router-dom";
import StationGrid from "./components/StationGrid";
import DataEntryDialog from "./components/Dialog/DataEntryDialog";
import { load, completePickup, DataRecord, fetchMenuItems, MenuItem, isActiveRepair, setRepairArchived, saveRepairPayment, updateRecord } from "./DataHandle/storage";
import { useLanguage } from "./context/LanguageContext";
import { formatWholeNumber } from "./lib/payment";
import Button from "./components/ui/Button";

export default function HomePage() {
  const { t, language } = useLanguage();
  const isAr = language === "ar";
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  const username = localStorage.getItem("username") || "";
  const hour = new Date().getHours();
  const greeting = isAr
    ? hour < 12
      ? "صباح الخير"
      : "مساء الخير"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";

  const [items, setItems] = useState<DataRecord[]>([]);
  const [dataEntryOpen, setDataEntryOpen] = useState(false);
  const [outOfStock, setOutOfStock] = useState<MenuItem[]>([]);

  const refreshStock = async () => {
    if (!isAdmin) return;
    const catalog = await fetchMenuItems();
    setOutOfStock(catalog.filter((part) => part.stock === 0));
  };

  const refreshRecords = async () => {
    try {
      const [updated] = await Promise.all([load(), refreshStock()]);
      setItems(updated);
    } catch (err) {
      console.warn("[HomePage refreshRecords] failed", err);
    }
  };

  useEffect(() => {
    load()
      .then(setItems)
      .catch(() => setItems([]));
    void refreshStock();
    const timer = isAdmin ? window.setInterval(refreshStock, 15_000) : undefined;
    return () => window.clearInterval(timer);
  }, []);

  async function saveOut(id: number, labor: number) {
    await completePickup(id, labor);
    await refreshRecords();
  }

  async function changeArchiveStatus(id: number, archived: boolean) {
    const updated = await setRepairArchived(id, archived);
    setItems((current) => current.map((record) => record.id === id ? { ...record, archivedAt: updated.archivedAt } : record));
  }

  async function recordPayment(id: number, paidPiastres: number) {
    const updated = await saveRepairPayment(id, paidPiastres);
    setItems((current) => current.map((record) => record.id === id ? { ...record, paidPiastres: updated.paidPiastres } : record));
  }

  async function saveRepairComment(id: number, notes: string) {
    if (!(await updateRecord(id, { notes }))) throw new Error("Could not save the repair comment.");
    setItems((current) => current.map((record) => record.id === id ? { ...record, notes, Notes: notes } : record));
  }

  const today = new Date().toLocaleDateString();
  const completedToday = items.filter((r) => r.Date_out && new Date(r.Date_out).toLocaleDateString() === today);
  const activeRepairs = items.filter(isActiveRepair);
  const revenue = completedToday
    .reduce(
      (sum, r) =>
        sum + (parseFloat(String(r.MaintinancePrice).replace(/[^0-9.-]+/g, "")) || 0),
      0
    );

  const metrics = [
    { label: t("activeSessionsCard"), value: activeRepairs.length, Icon: Timer, tone: "blue" },
    {
      label: t("currentCapacityCard"),
      value: new Set(activeRepairs.map((record) => record.repairCategory).filter(Boolean)).size,
      Icon: Wrench,
      tone: "violet",
    },
    {
      label: t("completedTodayCard"),
      value: completedToday.length,
      Icon: CheckCircle2,
      tone: "emerald",
    },
    {
      label: t("todaysRevenue"),
      value: `EGP ${formatWholeNumber(revenue)}`,
      Icon: Wallet,
      tone: "amber",
    },
  ];

  return (
    <div className="staff-dashboard w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white light:text-slate-900">
            {username ? `${greeting}, ${username}` : greeting}
          </h1>
          <p className="staff-dashboard-muted text-xs sm:text-sm">{t("homeSub")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/Parts">
              <Package className="h-4 w-4" aria-hidden="true" />
              {t("partsCatalog")}
            </Link>
          </Button>
          <Button type="button" onClick={() => setDataEntryOpen(true)} aria-haspopup="dialog">
            <span aria-hidden="true">+</span>
            {t("addJob")}
          </Button>
        </div>
      </div>

      <dl className="staff-dashboard-metrics">
        {metrics.map(({ label, value, Icon, tone }) => (
          <div key={label} className="staff-dashboard-metric" data-tone={tone}>
            <dt>
              <Icon size={17} aria-hidden="true" />
              {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {outOfStock.length > 0 && (
        <section role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-300 light:text-amber-900">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {isAr ? "قطع نفد مخزونها" : "Out-of-stock parts"} ({outOfStock.length})
            </h2>
            {isAdmin && (
              <Link to="/Parts" className="text-sm font-semibold underline">
                {isAr ? "إدارة مخزون القطع" : "Manage Parts Catalog"}
              </Link>
            )}
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {outOfStock.map((part) => (
              <li key={part.id} className="rounded-md border border-amber-500/30 px-2 py-1 text-xs">{part.name}</li>
            ))}
          </ul>
        </section>
      )}

      <StationGrid
        sessions={items}
        onRefresh={refreshRecords}
        onSaveOut={saveOut}
        onArchiveChange={changeArchiveStatus}
        onSavePayment={recordPayment}
        onSaveComment={saveRepairComment}
      />

      <DataEntryDialog
        open={dataEntryOpen}
        records={items}
        onOpenChange={setDataEntryOpen}
        onSuccess={refreshRecords}
      />
    </div>
  );
}
