import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, useSearchParams } from "react-router-dom";
import { useLanguage } from "./context/LanguageContext";
import AppNameSettings from "./components/AppNameSettings";
import { SubscriptionSummary } from "./components/ui/SubscriptionSummary";
import {
  AlertTriangle,
  Wrench,
  KeyRound,
  Plus,
  Settings,
  Shield,
  Trash2,
} from "./components/ui/Icons";
import { addDeviceBrand, loadDeviceBrands, removeDeviceBrand } from "./DataHandle/deviceBrands";

interface StationItem {
  id: number;
  name: string;
  stationType: string;
}

export default function AdminPage() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab");
  const activeTab = tab === "system" ? tab : "stations";

  // Model suggestions
  const [stations, setStations] = useState<StationItem[]>([]);
  const [newStationName, setNewStationName] = useState("");
  const [newStationType, setNewStationType] = useState("");
  const [deviceBrands, setDeviceBrands] = useState<string[]>([]);
  const [newBrand, setNewBrand] = useState("");
  const [brandError, setBrandError] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);
  // System
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "station" | "brand";
    id?: number;
    name: string;
  } | null>(null);
  const [techPassword, setTechPassword] = useState("");
  const [resetMsg, setResetMsg] = useState<{ success: boolean; text: string } | null>(null);

  const fetchStations = async () => {
    try {
      const stRes = await fetch("/api/stations");
      if (stRes.ok) setStations(await stRes.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchStations();
    loadDeviceBrands().then((brands) => {
      setDeviceBrands(brands);
      setNewStationType((current) => brands.includes(current) ? current : "");
    }).catch(() => {
      setBrandError(isAr ? "تعذر تحميل العلامات التجارية." : "Could not load brands.");
    });
  }, [isAr]);

  const handleAddBrand = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newBrand.trim();
    if (!name || savingBrand) return;

    setSavingBrand(true);
    setBrandError("");
    try {
      const savedName = await addDeviceBrand(name);
      if (!savedName) {
        setBrandError(isAr ? "هذه العلامة التجارية موجودة بالفعل." : "This brand already exists.");
        return;
      }
      setDeviceBrands(await loadDeviceBrands());
      setNewStationType(savedName);
      setNewBrand("");
    } catch {
      setBrandError(isAr ? "تعذر حفظ العلامة التجارية." : "Could not save the brand.");
    } finally {
      setSavingBrand(false);
    }
  };

  const handleRemoveBrand = async (name: string) => {
    setSavingBrand(true);
    setBrandError("");
    try {
      await removeDeviceBrand(name);
      const remaining = deviceBrands.filter((brand) => brand !== name);
      setDeviceBrands(remaining);
      setNewStationType((current) => remaining.includes(current) ? current : "");
    } catch {
      setBrandError(isAr ? "تعذر إزالة العلامة التجارية." : "Could not remove the brand.");
    } finally {
      setSavingBrand(false);
    }
  };

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStationName.trim() || (newStationType && !deviceBrands.includes(newStationType))) return;
    const res = await fetch("/api/stations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newStationName.trim(), stationType: newStationType }),
    });
    if (res.ok) {
      setNewStationName("");
      fetchStations();
    }
  };

  const handleDeleteStation = async (id: number) => {
    const res = await fetch(`/api/stations/${id}`, { method: "DELETE" });
    if (res.ok) fetchStations();
  };

  const handleResetDatabase = async () => {
    if (!techPassword.trim()) return;
    setResetMsg(null);
    const res = await fetch("/api/admin/reset-database", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ techPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setTechPassword("");
      setResetMsg({ success: true, text: isAr ? "تمت إعادة تعيين قاعدة البيانات" : "Database reset complete" });
      fetchStations();
    } else {
      setResetMsg({ success: false, text: data.error || "Reset failed" });
    }
  };

  if (tab === "menu") return <Navigate to="/Parts" replace />;

  const tabs = [
    { id: "stations" as const, label: isAr ? "الموديلات" : "Models", Icon: Wrench },
    { id: "system" as const, label: isAr ? "النظام والترخيص" : "System & License", Icon: Settings },
  ];

  return (
    <div className="admin-panel w-full space-y-6">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--shell-border)] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--shell-text)]">
            {isAr ? "لوحة تحكم الإدارة" : "Admin Settings Console"}
          </h1>
          <p className="text-sm text-[var(--shell-text-muted)] mt-1">
            {isAr
              ? "إدارة الموديلات وإعدادات النظام"
              : "Manage model suggestions and system preferences"}
          </p>
        </div>

        {/* Segmented Navigation */}
        <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-1 self-start sm:self-auto">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSearchParams(id === "stations" ? {} : { tab: id }, { replace: true })}
                className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Models */}
      {activeTab === "stations" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          <section className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold">{isAr ? "العلامات التجارية" : "Brands"}</h2>
            <form onSubmit={handleAddBrand} className="space-y-2">
              <label htmlFor="new-brand" className="block text-xs font-semibold">
                {isAr ? "اسم العلامة التجارية" : "Brand name"}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="new-brand"
                  value={newBrand}
                  onChange={(event) => setNewBrand(event.target.value)}
                  required
                  maxLength={80}
                  className="min-w-0 flex-1 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm"
                />
                <button
                  type="submit"
                  disabled={savingBrand || !newBrand.trim()}
                  className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {isAr ? "إضافة علامة تجارية" : "Add Brand"}
                </button>
              </div>
              {brandError && <p role="alert" className="text-xs text-red-400">{brandError}</p>}
            </form>
            <ul className="flex max-h-32 flex-wrap gap-2 overflow-y-auto shell-scroll">
              {deviceBrands.map((name) => (
                <li key={name} className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--shell-border)] px-2.5 py-1 text-xs">
                  <span className="break-all">{name}</span>
                  <button
                    type="button"
                    disabled={savingBrand}
                    aria-label={isAr ? `إزالة ${name}` : `Remove ${name}`}
                    onClick={() => setConfirmDelete({ type: "brand", name })}
                    className="shrink-0 rounded p-1 text-red-400 hover:bg-red-500/15 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Models Card */}
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-600">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--shell-text)]">
                    {isAr ? "الموديلات" : "Models"}
                  </h2>
                  <p className="text-xs text-[var(--shell-text-muted)]">
                    {isAr ? "إدارة اقتراحات الموديلات وأسماء العناصر عند الاستلام" : "Manage model and item name suggestions for intake"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-0.5 text-xs font-semibold text-indigo-400 light:text-indigo-700 tabular-nums">
                {stations.length}
              </span>
            </div>

            <form onSubmit={handleAddStation} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newStationName}
                onChange={(e) => setNewStationName(e.target.value)}
                placeholder={isAr ? "الموديل أو اسم العنصر" : "Model or item name"}
                className="flex-1 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <select
                aria-label={isAr ? "العلامة التجارية" : "Brand"}
                value={newStationType}
                onChange={(e) => setNewStationType(e.target.value)}
                className="sm:w-36 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              >
                <option value="">{isAr ? "بدون علامة تجارية" : "No brand"}</option>
                {deviceBrands.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? "إضافة" : "Add"}</span>
              </button>
            </form>

            {stations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--shell-border)] py-8 text-center text-xs text-[var(--shell-text-muted)]">
                {isAr ? "لا توجد أجهزة مضافة بعد" : "No models added yet"}
              </div>
            ) : (
              <div className="divide-y divide-[var(--shell-border-subtle)] max-h-[380px] overflow-y-auto shell-scroll pe-1">
                {stations.map((st) => (
                  <div
                    key={st.id}
                    className="py-2.5 px-2 -mx-2 rounded-xl hover:bg-[var(--shell-hover)] flex items-center justify-between gap-3 text-sm transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-semibold text-[var(--shell-text)] truncate">
                        {st.name}
                      </span>
                      {st.stationType && (
                        <span className="shrink-0 rounded-md bg-[var(--shell-workspace)] border border-[var(--shell-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--shell-text-secondary)]">
                          {st.stationType}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: "station", id: st.id, name: st.name })}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors shrink-0"
                      title={isAr ? "حذف" : "Delete"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* Tab 2: System & License */}
      {activeTab === "system" && (
        <div className="admin-system grid items-start gap-4 sm:gap-5">
          <AppNameSettings />
          <section className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-3">
            <SubscriptionSummary showDates />
          </section>

          {/* Reset database Card */}
          <div className="min-w-0 rounded-2xl border border-red-500/30 light:border-red-300 bg-red-950/20 light:bg-red-50 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-red-400 light:text-red-700 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{isAr ? "إعادة تعيين قاعدة البيانات" : "Reset database"}</span>
              </h2>
              <p className="text-xs text-[var(--shell-text-secondary)] mt-1">
                {isAr
                  ? "ستُحذف تذاكر الإصلاح والقطع المسجلة عليها والسجلات وحسابات غير المسؤولين."
                  : "Resetting deletes repair tickets, parts line items, logs, and non-admin accounts."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <input
                type="password"
                value={techPassword}
                onChange={(e) => setTechPassword(e.target.value)}
                placeholder={isAr ? "كلمة مرور الدعم الفني" : "Tech Password"}
                className="min-w-0 basis-40 grow h-10 rounded-xl border border-red-500/30 light:border-red-300 bg-[var(--shell-workspace)] light:bg-white light:text-slate-900 px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleResetDatabase}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                {isAr ? "إعادة تعيين" : "Reset Database"}
              </button>
            </div>
            {resetMsg && (
              <div role="status" className={`text-xs font-medium ${resetMsg.success ? "status-success" : "text-red-400 light:text-red-700"}`}>
                {resetMsg.text}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmDelete &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="app-shell-popover w-full max-w-sm rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400 shrink-0">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[var(--shell-text)]">
                    {isAr ? "تأكيد الحذف" : "Confirm Delete"}
                  </h3>
                  <p className="text-xs text-[var(--shell-text-muted)]">
                    {confirmDelete.type === "brand"
                      ? isAr
                        ? `إزالة "${confirmDelete.name}" من اقتراحات العلامات التجارية؟ تبقى الإصلاحات والموديلات المسجلة محفوظة.`
                        : `Remove "${confirmDelete.name}" from brand suggestions? Existing repairs and saved models will be kept.`
                      : isAr
                      ? `هل أنت متأكد من حذف "${confirmDelete.name}"؟`
                      : `Are you sure you want to delete "${confirmDelete.name}"?`}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="h-9 px-4 rounded-xl border border-[var(--shell-border)] text-sm font-medium hover:bg-[var(--shell-hover)] transition-colors"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDelete;
                    setConfirmDelete(null);
                    if (target.type === "brand") {
                      await handleRemoveBrand(target.name);
                    } else if (target.type === "station" && target.id != null) {
                      await handleDeleteStation(target.id);
                    }
                  }}
                  className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors"
                >
                  {isAr ? "حذف" : "Delete"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
