import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "./context/LanguageContext";
import DataGrid from "./components/ui/DataGrid";
import { SubscriptionSummary } from "./components/ui/SubscriptionSummary";
import {
  applyFontScale,
  DEFAULT_FONT_SCALE,
  getStoredFontScale,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
} from "./lib/fontScale";
import {
  AlertTriangle,
  Package,
  Smartphone,
  KeyRound,
  Plus,
  Settings,
  Shield,
  Trash2,
} from "./components/ui/Icons";
import { addPhoneBrand, loadPhoneBrands, removePhoneBrand } from "./DataHandle/phoneBrands";
import type { MenuItem } from "./DataHandle/storage";
import { formatWholeNumber } from "./lib/payment";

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
  const activeTab = tab === "menu" || tab === "system" ? tab : "stations";

  // Stations & Rates
  const [stations, setStations] = useState<StationItem[]>([]);
  const [newStationName, setNewStationName] = useState("");
  const [newStationType, setNewStationType] = useState("Apple");
  const [phoneBrands, setPhoneBrands] = useState<string[]>([]);
  const [newBrand, setNewBrand] = useState("");
  const [brandError, setBrandError] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);
  // Parts Catalog
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuName, setMenuName] = useState("");
  const [menuCategory, setMenuCategory] = useState("Part");
  const [menuPrice, setMenuPrice] = useState("");
  const [menuStock, setMenuStock] = useState("");
  const [stockEdit, setStockEdit] = useState<{ id: number; expectedStock: number; value: string } | null>(null);
  const [savingStock, setSavingStock] = useState(false);
  const [menuError, setMenuError] = useState("");

  // System
  const [fontScale, setFontScale] = useState<number>(() => getStoredFontScale());
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "station" | "menu" | "brand";
    id?: number;
    name: string;
  } | null>(null);
  const [techPassword, setTechPassword] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  const fetchAll = async () => {
    try {
      const [stRes, mnRes] = await Promise.all([
        fetch("/api/stations"),
        fetch("/api/menu"),
      ]);
      if (stRes.ok) setStations(await stRes.json());
      if (mnRes.ok) setMenuItems(await mnRes.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAll();
    loadPhoneBrands().then((brands) => {
      setPhoneBrands(brands);
      setNewStationType((current) => brands.includes(current) ? current : brands[0] ?? "");
    }).catch(() => {
      setBrandError(isAr ? "تعذر تحميل مورّدي الهواتف." : "Could not load phone vendors.");
    });
  }, [isAr]);

  const handleAddBrand = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newBrand.trim();
    if (!name || savingBrand) return;

    setSavingBrand(true);
    setBrandError("");
    try {
      const savedName = await addPhoneBrand(name);
      if (!savedName) {
        setBrandError(isAr ? "هذا المورّد موجود بالفعل." : "This vendor already exists.");
        return;
      }
      setPhoneBrands(await loadPhoneBrands());
      setNewStationType(savedName);
      setNewBrand("");
    } catch {
      setBrandError(isAr ? "تعذر حفظ مورّد الهاتف." : "Could not save the phone vendor.");
    } finally {
      setSavingBrand(false);
    }
  };

  const handleRemoveBrand = async (name: string) => {
    setSavingBrand(true);
    setBrandError("");
    try {
      if (!(await removePhoneBrand(name))) {
        setBrandError(isAr ? "يجب الإبقاء على مورّد واحد على الأقل." : "Keep at least one phone vendor.");
        return;
      }
      const remaining = phoneBrands.filter((brand) => brand !== name);
      setPhoneBrands(remaining);
      setNewStationType((current) => remaining.includes(current) ? current : remaining[0] ?? "");
    } catch {
      setBrandError(isAr ? "تعذر إزالة مورّد الهاتف." : "Could not remove the phone vendor.");
    } finally {
      setSavingBrand(false);
    }
  };

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStationName.trim() || !phoneBrands.includes(newStationType)) return;
    const res = await fetch("/api/stations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newStationName.trim(), stationType: newStationType }),
    });
    if (res.ok) {
      setNewStationName("");
      fetchAll();
    }
  };

  const handleDeleteStation = async (id: number) => {
    const res = await fetch(`/api/stations/${id}`, { method: "DELETE" });
    if (res.ok) fetchAll();
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuName.trim() || !menuPrice || !menuStock) return;
    setMenuError("");
    const res = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: menuName.trim(),
        category: menuCategory,
        price: Number(menuPrice),
        stock: Number(menuStock),
      }),
    });
    if (res.ok) {
      setMenuName("");
      setMenuPrice("");
      setMenuStock("");
      fetchAll();
    } else {
      setMenuError((await res.json()).error || "Could not add this part.");
    }
  };

  const handleSaveStock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stockEdit || !stockEdit.value || savingStock) return;
    setSavingStock(true);
    setMenuError("");
    try {
      const res = await fetch(`/api/menu/${stockEdit.id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: Number(stockEdit.value), expectedStock: stockEdit.expectedStock }),
      });
      if (res.ok || res.status === 409) setStockEdit(null);
      if (!res.ok) setMenuError((await res.json()).error || "Could not save stock.");
      await fetchAll();
    } catch {
      setMenuError("Could not save stock.");
    } finally {
      setSavingStock(false);
    }
  };

  const handleDeleteMenu = async (id: number) => {
    const res = await fetch(`/api/menu/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMenuError("");
      setStockEdit((edit) => edit?.id === id ? null : edit);
      fetchAll();
    } else {
      setMenuError("Could not remove this part.");
    }
  };

  const handleResetDatabase = async () => {
    if (!techPassword.trim()) return;
    setResetMsg("");
    const res = await fetch("/api/admin/reset-database", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ techPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setTechPassword("");
      setResetMsg(isAr ? "تمت إعادة تعيين قاعدة البيانات" : "Database reset complete");
      fetchAll();
    } else {
      setResetMsg(data.error || "Reset failed");
    }
  };

  const tabs = [
    { id: "stations" as const, label: isAr ? "موديلات الهواتف" : "Phone Models", Icon: Smartphone },
    { id: "menu" as const, label: isAr ? "دليل قطع الغيار" : "Parts Catalog", Icon: Package },
    { id: "system" as const, label: isAr ? "النظام" : "System", Icon: Settings },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--shell-border)] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--shell-text)]">
            {isAr ? "لوحة تحكم الإدارة" : "Admin Settings Console"}
          </h1>
          <p className="text-sm text-[var(--shell-text-muted)] mt-1">
            {isAr
              ? "إدارة الأجهزة، التسعير، دليل قطع الغيار، وإعدادات النظام"
              : "Manage phone models, parts, and system preferences"}
          </p>
        </div>

        {/* 3-Tab Segmented Navigation */}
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

      {/* Tab 1: Phone Models */}
      {activeTab === "stations" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          <section className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold">{isAr ? "مورّدو الهواتف" : "Phone Vendors"}</h2>
            <form onSubmit={handleAddBrand} className="space-y-2">
              <label htmlFor="new-phone-vendor" className="block text-xs font-semibold">
                {isAr ? "اسم المورّد أو العلامة التجارية" : "Vendor or brand name"}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="new-phone-vendor"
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
                  {isAr ? "إضافة مورّد" : "Add Vendor"}
                </button>
              </div>
              {brandError && <p role="alert" className="text-xs text-red-400">{brandError}</p>}
            </form>
            <ul className="flex max-h-32 flex-wrap gap-2 overflow-y-auto shell-scroll">
              {phoneBrands.map((name) => (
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

          {/* Phone Models Card */}
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-600">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--shell-text)]">
                    {isAr ? "موديلات الهواتف" : "Phone Models"}
                  </h2>
                  <p className="text-xs text-[var(--shell-text-muted)]">
                    {isAr ? "إدارة اقتراحات موديلات الهواتف عند الاستلام" : "Manage phone model suggestions for intake"}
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
                placeholder={isAr ? "موديل الهاتف (مثال: iPhone 16)" : "Phone model (e.g. iPhone 16)"}
                className="flex-1 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <select
                aria-label={isAr ? "العلامة التجارية" : "Phone Brand"}
                value={newStationType}
                onChange={(e) => setNewStationType(e.target.value)}
                className="sm:w-36 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              >
                {phoneBrands.map((type) => (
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
                {isAr ? "لا توجد أجهزة مضافة بعد" : "No phone models added yet"}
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
                      <span className="shrink-0 rounded-md bg-[var(--shell-workspace)] border border-[var(--shell-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--shell-text-secondary)]">
                        {st.stationType}
                      </span>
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

      {/* Tab 2: Parts Catalog */}
      {activeTab === "menu" && (
        <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-600">
                <Package className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--shell-text)]">
                  {isAr ? "إدارة قطع الغيار" : "Parts Catalog"}
                </h2>
                <p className="text-xs text-[var(--shell-text-muted)]">
                  {isAr ? "إضافة أو حذف الأصناف المتاحة للطلبات" : "Manage parts available for repair tickets"}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-0.5 text-xs font-semibold text-indigo-400 light:text-indigo-700 tabular-nums">
              {menuItems.length}
            </span>
          </div>

          <form onSubmit={handleAddMenu} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              placeholder={isAr ? "اسم الصنف" : "Item name"}
              className="sm:col-span-4 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            />
            <select
              value={menuCategory}
              onChange={(e) => setMenuCategory(e.target.value)}
              className="sm:col-span-2 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            >
              <option value="Part">Part</option>
              <option value="Accessory">Accessory</option>
              <option value="Other">Other</option>
            </select>
            <input
              type="number"
              min="0"
              step="any"
              value={menuPrice}
              onChange={(e) => setMenuPrice(e.target.value)}
              placeholder={isAr ? "السعر (جنيه)" : "Price (EGP)"}
              className="sm:col-span-2 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            />
            <input
              type="number"
              min="0"
              step="1"
              required
              aria-label={isAr ? "المخزون الأولي" : "Starting stock"}
              placeholder={isAr ? "المخزون" : "Stock"}
              value={menuStock}
              onChange={(event) => setMenuStock(event.target.value)}
              className="sm:col-span-2 h-10 min-w-0 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-2 h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? "إضافة صنف" : "Add Item"}</span>
            </button>
          </form>

          {menuError && <p role="alert" className="text-sm text-red-400 light:text-red-700">{menuError}</p>}
          {stockEdit && (
            <form onSubmit={handleSaveStock} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--shell-border)] p-3 text-sm">
              <label htmlFor="update-part-stock">
                {isAr ? "المخزون الحالي" : "Stock on hand"} · {menuItems.find((item) => item.id === stockEdit.id)?.name}
              </label>
              <input
                key={stockEdit.id}
                id="update-part-stock"
                type="number"
                min="0"
                step="1"
                autoFocus
                required
                value={stockEdit.value}
                onChange={(event) => setStockEdit({ ...stockEdit, value: event.target.value })}
                className="w-24 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-2 py-1"
              />
              <button type="submit" disabled={savingStock} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">
                {isAr ? "حفظ" : "Save"}
              </button>
              <button type="button" disabled={savingStock} onClick={() => setStockEdit(null)} className="rounded-lg px-2 py-1">
                {isAr ? "إلغاء" : "Cancel"}
              </button>
            </form>
          )}
          <DataGrid<MenuItem>
            data={menuItems}
            rowKey={(item) => item.id}
            searchable
            searchPlaceholder={isAr ? "البحث في قطع الغيار…" : "Search parts…"}
            emptyMessage={menuItems.length ? undefined : (isAr ? "لا توجد أصناف في القائمة بعد" : "No parts added yet")}
            cardsOnSmallScreens
            columns={[
              {
                key: "name",
                header: isAr ? "الصنف" : "Part",
                minWidth: 140,
                flex: 2,
                sortable: true,
                accessor: (item) => item.name,
                render: (item) => <span className="font-semibold">{item.name}</span>,
              },
              {
                key: "category",
                header: isAr ? "الفئة" : "Category",
                minWidth: 100,
                sortable: true,
                accessor: (item) => item.category,
                render: (item) => item.category,
              },
              {
                key: "price",
                header: isAr ? "السعر" : "Price",
                minWidth: 100,
                sortable: true,
                accessor: (item) => item.price,
                render: (item) => `${formatWholeNumber(item.price)} EGP`,
              },
              {
                key: "stock",
                header: isAr ? "المخزون" : "Stock",
                minWidth: 125,
                sortable: true,
                accessor: (item) => item.stock,
                render: (item) => (
                  <button
                    type="button"
                    disabled={savingStock}
                    onClick={() => {
                      setMenuError("");
                      setStockEdit({ id: item.id, expectedStock: item.stock, value: String(item.stock) });
                    }}
                    aria-label={isAr ? `تعديل مخزون ${item.name}` : `Edit stock for ${item.name}`}
                    className="rounded-lg border border-[var(--shell-border)] px-2 py-1 text-xs font-semibold"
                  >
                    {item.stock === 0
                      ? (isAr ? "نفد المخزون" : "Out of stock")
                      : (isAr ? `${item.stock} متاح` : `${item.stock} in stock`)}
                  </button>
                ),
              },
              {
                key: "actions",
                header: isAr ? "إجراءات" : "Actions",
                width: "88px",
                align: "center",
                hideable: false,
                render: (item) => (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ type: "menu", id: item.id, name: item.name })}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors"
                    aria-label={isAr ? `حذف ${item.name}` : `Remove ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* Tab 3: System */}
      {activeTab === "system" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-3">
            <SubscriptionSummary />
          </section>
          {/* Display Font Scale Card */}
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[var(--shell-text)]">
                {isAr ? "حجم خط الواجهة" : "Display Font Scale"}
              </h2>
              <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
                {isAr ? "تعديل حجم النصوص في جميع الصفحات" : "Adjust global typography scale across the interface"}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={MIN_FONT_SCALE}
                max={MAX_FONT_SCALE}
                step={5}
                value={fontScale}
                onChange={(e) => setFontScale(applyFontScale(Number(e.target.value)))}
                className="flex-1 accent-indigo-500"
              />
              <span className="text-sm font-mono font-semibold w-14 text-end text-[var(--shell-text)] tabular-nums">
                {fontScale}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[95, DEFAULT_FONT_SCALE, 110, 120].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFontScale(applyFontScale(preset))}
                  className={`h-9 rounded-xl text-xs font-semibold border transition-colors ${
                    fontScale === preset
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-[var(--shell-border)] bg-[var(--shell-workspace)] text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)]"
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          {/* Danger Zone Card */}
          <div className="lg:col-span-2 rounded-2xl border border-red-500/30 light:border-red-300 bg-red-950/20 light:bg-red-50 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-red-400 light:text-red-700 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{isAr ? "منطقة الخطر" : "Danger Zone"}</span>
              </h2>
              <p className="text-xs text-[var(--shell-text-secondary)] mt-1">
                {isAr
                  ? "إعادة تعيين قاعدة البيانات ستحذف جميع الجلسات والسجلات."
                  : "Resetting the database wipes all repair tickets, parts line items, and logs."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
              <input
                type="password"
                value={techPassword}
                onChange={(e) => setTechPassword(e.target.value)}
                placeholder={isAr ? "كلمة مرور الإدارة" : "Tech Password"}
                className="flex-1 h-10 rounded-xl border border-red-500/30 light:border-red-300 bg-[var(--shell-workspace)] light:bg-white light:text-slate-900 px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleResetDatabase}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                {isAr ? "إعادة تعيين" : "Reset Database"}
              </button>
            </div>
            {resetMsg && <div className="text-xs text-amber-400 light:text-amber-700 font-medium">{resetMsg}</div>}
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
                        ? `إزالة "${confirmDelete.name}" من قوائم الاختيار؟ تبقى الإصلاحات والموديلات المسجلة محفوظة.`
                        : `Remove "${confirmDelete.name}" from the dropdowns? Existing repairs and saved models will be kept.`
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
                    } else if (target.type === "menu" && target.id != null) {
                      await handleDeleteMenu(target.id);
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
