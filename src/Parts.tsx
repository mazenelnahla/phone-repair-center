import { useEffect, useRef, useState } from "react";
import { Plus, Pencil } from "lucide-react";
import Button from "./components/ui/Button";
import AddPartDialog from "./components/Dialog/AddPartDialog";
import AssignPartDialog from "./components/Dialog/AssignPartDialog";
import DataGrid, { type DataGridColumn } from "./components/ui/DataGrid";
import { useLanguage } from "./context/LanguageContext";
import { deleteMenuItem, fetchMenuItems, type CatalogPart, type MenuItem } from "./DataHandle/storage";
import { formatWholeNumber } from "./lib/payment";

type PartsRow = CatalogPart & Partial<Pick<MenuItem, "category" | "stock">>;

export default function PartsPage() {
  const { isRtl, t } = useLanguage();
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  const [parts, setParts] = useState<PartsRow[] | null>(null);
  const [assigningPart, setAssigningPart] = useState<CatalogPart | null>(null);
  const [assignedTicket, setAssignedTicket] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stockEdit, setStockEdit] = useState<{ id: number; expectedStock: number; value: string } | null>(null);
  const [error, setError] = useState("");
  const addTrigger = useRef<HTMLButtonElement | null>(null);
  const assignTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let active = true;
    const itemsRequest = isAdmin ? fetchMenuItems() : fetchMenuItems("prices");
    void itemsRequest.then((items) => {
      if (active) setParts(items);
    });
    return () => { active = false; };
  }, [isAdmin]);

  function closeAssignment() {
    setAssigningPart(null);
    requestAnimationFrame(() => assignTrigger.current?.focus());
  }

  function handleAssigned(ticketId: number) {
    setAssignedTicket(ticketId);
    closeAssignment();
    void fetchMenuItems().then(setParts);
  }

  function closeAddPart() {
    setAdding(false);
    requestAnimationFrame(() => addTrigger.current?.focus());
  }

  const handleSaveStock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stockEdit || !stockEdit.value || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/menu/${stockEdit.id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: Number(stockEdit.value), expectedStock: stockEdit.expectedStock }),
      });
      if (res.ok || res.status === 409) setStockEdit(null);
      if (!res.ok) setError((await res.json()).error || (isRtl ? "تعذر حفظ المخزون." : "Could not save stock."));
      setParts(await fetchMenuItems());
    } catch {
      setError((isRtl ? "تعذر حفظ المخزون." : "Could not save stock."));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataGridColumn<PartsRow>[] = [
    {
      key: "name",
      header: isRtl ? "الصنف" : "Part",
      minWidth: 140,
      flex: 2,
      accessor: (part) => part.name,
      render: (part) => <span className="whitespace-normal break-words font-semibold">{part.name}</span>,
    },
    {
      key: "category",
      header: isRtl ? "الفئة" : "Category",
      minWidth: 100,
      accessor: (part) => part.category,
      render: (part) => part.category,
    },
    {
      key: "price",
      header: isRtl ? "السعر" : "Price",
      minWidth: 95,
      align: "end",
      accessor: (part) => part.price,
      render: (part) => <bdi className="whitespace-nowrap tabular-nums">{formatWholeNumber(part.price)} {isRtl ? "ج.م." : "EGP"}</bdi>,
    },
    {
      key: "stock",
      header: isRtl ? "المخزون" : "Stock",
      minWidth: 150,
      align: "end",
      accessor: (part) => part.stock,
      render: (part) => (
        <Button
          variant="ghost"
          size="mini"
          disabled={saving || part.stock == null}
          aria-label={isRtl ? `تعديل مخزون ${part.name}` : `Edit stock for ${part.name}`}
          onClick={() => {
            if (part.stock == null) return;
            setAssignedTicket(null);
            setError("");
            setStockEdit({ id: part.id, expectedStock: part.stock, value: String(part.stock) });
          }}
        >
          {part.stock === 0
            ? <span className="text-amber-300 light:text-amber-800">{isRtl ? "نفد المخزون" : "Out of stock"}</span>
            : <span className="tabular-nums">{formatWholeNumber(part.stock ?? 0)}</span>}
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ),
    },
    {
      key: "assign",
      header: t("colActions"),
      minWidth: 150,
      sortable: false,
      filterable: false,
      hideable: false,
      align: "end",
      render: (part) => (
        <Button
          type="button"
          size="mini"
          variant="outline"
          aria-label={`${t("assignPart")} · ${part.name}`}
          aria-haspopup="dialog"
          disabled={(part.stock ?? 0) <= 0}
          onClick={(event) => {
            assignTrigger.current = event.currentTarget;
            setAssignedTicket(null);
            setAssigningPart(part);
          }}
        >
          {t("assignPart")}
        </Button>
      ),
    },
  ];

  return (
    <div className="flex h-full min-h-56 flex-col gap-4">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-[var(--shell-text)]">{t("partsCatalog")}</h1>
        {isAdmin && (
          <Button
            ref={addTrigger}
            disabled={saving || parts === null}
            aria-haspopup="dialog"
            onClick={() => {
              setStockEdit(null);
              setAssignedTicket(null);
              setError("");
              setAdding(true);
            }}
          >
            <Plus className="h-4 w-4" />
            {isRtl ? "إضافة قطعة" : "Add Part"}
          </Button>
        )}
      </div>
      {isAdmin && adding && (
        <AddPartDialog
          onClose={closeAddPart}
          onAdded={() => {
            closeAddPart();
            void fetchMenuItems().then(setParts);
          }}
        />
      )}
      {error && <p role="alert" className="text-sm text-red-400 light:text-red-700">{error}</p>}
      {stockEdit && (
        <form onSubmit={handleSaveStock} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--shell-border)] p-3 text-sm">
          <label htmlFor="update-part-stock">
            {isRtl ? "المخزون الحالي" : "Stock on hand"} · {parts?.find((item) => item.id === stockEdit.id)?.name}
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
          <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">
            {isRtl ? "حفظ" : "Save"}
          </button>
          <button type="button" disabled={saving} onClick={() => { setStockEdit(null); setError(""); }} className="rounded-lg px-2 py-1">
            {isRtl ? "إلغاء" : "Cancel"}
          </button>
        </form>
      )}
      {isAdmin && assignedTicket !== null && (
        <p role="status" className="shrink-0 text-sm text-emerald-300 light:text-emerald-800">
          {t("partAssignedToRepair")} <bdi>#{assignedTicket}</bdi>
        </p>
      )}
      <DataGrid
        data={parts ?? []}
        bulkDelete={isAdmin ? {
          remove: (part) => deleteMenuItem(part.id),
          refresh: async () => {
            setStockEdit(null);
            setError("");
            setParts(await fetchMenuItems());
          },
        } : undefined}
        columns={isAdmin ? columns : columns.filter(({ key }) => key === "name" || key === "price")}
        rowKey={(part) => part.id}
        loading={parts === null}
        loadingMessage={t("loadingStockParts")}
        emptyMessage={parts?.length ? undefined : t("noCatalogParts")}
        searchPlaceholder={isRtl ? "البحث في قطع الغيار…" : "Search parts…"}
        defaultDensity="compact"
        className="flex min-h-0 flex-1 flex-col"
        viewportClassName="min-h-0 max-h-none flex-1 overscroll-contain"
        viewportLabel={t("partsCatalog")}
      />
      {isAdmin && assigningPart && (
        <AssignPartDialog part={assigningPart} onAssigned={handleAssigned} onClose={closeAssignment} />
      )}
    </div>
  );
}
