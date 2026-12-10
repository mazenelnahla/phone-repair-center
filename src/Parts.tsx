import { useEffect, useRef, useState } from "react";
import Button from "./components/ui/Button";
import AssignPartDialog from "./components/Dialog/AssignPartDialog";
import DataGrid, { type DataGridColumn } from "./components/ui/DataGrid";
import { useLanguage } from "./context/LanguageContext";
import { fetchMenuItems, type CatalogPart, type MenuItem } from "./DataHandle/storage";
import { formatWholeNumber } from "./lib/payment";

type PartsRow = CatalogPart & Partial<Pick<MenuItem, "category" | "stock">>;

export default function PartsPage() {
  const { isRtl, t } = useLanguage();
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  const [parts, setParts] = useState<PartsRow[] | null>(null);
  const [assigningPart, setAssigningPart] = useState<CatalogPart | null>(null);
  const [assignedTicket, setAssignedTicket] = useState<number | null>(null);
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
      minWidth: 115,
      align: "end",
      accessor: (part) => part.stock,
      render: (part) => (part.stock ?? 0) === 0
        ? <span className="text-amber-300 light:text-amber-800">{isRtl ? "نفد المخزون" : "Out of stock"}</span>
        : <span className="tabular-nums">{formatWholeNumber(part.stock ?? 0)}</span>,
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
      <h1 className="shrink-0 text-2xl font-bold text-[var(--shell-text)]">{t("partsCatalog")}</h1>
      {isAdmin && assignedTicket !== null && (
        <p role="status" className="shrink-0 text-sm text-emerald-300 light:text-emerald-800">
          {t("partAssignedToRepair")} <bdi>#{assignedTicket}</bdi>
        </p>
      )}
      <DataGrid
        data={parts ?? []}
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
