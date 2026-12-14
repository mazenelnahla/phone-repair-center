import { createPortal } from "react-dom";
import DeleteDialog from "../Dialog/DeleteDialog";
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Filter,
  Search,
  X,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { toArabicIndicDigits, toWesternDigits } from "../../lib/digits";
import { cn } from "../../lib/utils";

export type DataGridAlign = "start" | "center" | "end";
export type DataGridDensity = "compact" | "standard" | "comfortable";

export interface DataGridColumnFilterOption {
  value: string;
  label: string;
}

export interface DataGridColumn<T> {
  key: string;
  header: React.ReactNode;
  headerLabel?: string;
  /** CSS grid track size, e.g. "64px", "minmax(140px, 1.2fr)", "180px" */
  width?: string;
  minWidth?: number;
  flex?: number;
  align?: DataGridAlign;
  sortable?: boolean;
  filterable?: boolean;
  hideable?: boolean;
  noPrint?: boolean;
  /** Value used for sorting & default text filtering */
  accessor?: (row: T, index: number) => string | number | null | undefined;
  /** Optional custom filter predicate for column text/option filter */
  filterFn?: (row: T, filterText: string, optionValue: string) => boolean;
  /** Optional segmented filter options for the column (e.g. All / Active / Completed) */
  filterOptions?: DataGridColumnFilterOption[];
  defaultFilterOption?: string;
  render: (row: T, index: number) => React.ReactNode;
}

export interface DataGridProps<T> {
  data: T[];
  columns: DataGridColumn<T>[];
  rowKey: (row: T, index: number) => string | number;
  loading?: boolean;
  loadingMessage?: string;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T, index: number) => string;
  /** Controlled or uncontrolled page index (0-based) */
  page?: number;
  onPageChange?: (page: number) => void;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  /** Show top quick-search input inside DataGrid toolbar */
  searchable?: boolean;
  externalSearch?: { value: string; onChange: (value: string) => void };
  searchPlaceholder?: string;
  defaultDensity?: DataGridDensity;
  toolbarActions?: React.ReactNode;
  /** Optional print container ID & print header */
  printId?: string;
  printHeader?: (filteredRows: T[]) => React.ReactNode;
  onFilteredDataChange?: (rows: T[]) => void;
  bulkDelete?: {
    remove: (row: T) => Promise<boolean>;
    refresh: () => Promise<void>;
    canDelete?: (row: T) => boolean;
  };
  cardsOnSmallScreens?: boolean;
  className?: string;
  viewportClassName?: string;
  viewportLabel?: string;
}

export function DataGrid<T>({
  data,
  columns,
  rowKey,
  loading = false,
  loadingMessage,
  emptyMessage,
  onRowClick,
  rowClassName,
  page: controlledPage,
  onPageChange,
  defaultPageSize = 15,
  pageSizeOptions = [10, 15, 25, 50, 100],
  searchable = true,
  externalSearch,
  searchPlaceholder,
  defaultDensity = "standard",
  toolbarActions,
  printId,
  printHeader,
  onFilteredDataChange,
  bulkDelete,
  cardsOnSmallScreens = false,
  className,
  viewportClassName,
  viewportLabel,
}: DataGridProps<T>) {
  const { isRtl: isAr } = useLanguage();
  const formatDigits = (value: string | number) => isAr ? toArabicIndicDigits(String(value)) : String(value);
  const direction = isAr ? "rtl" : "ltr";

  const density = defaultDensity;
  const [quickSearch, setInternalSearch] = useState("");
  const searchValue = externalSearch?.value ?? quickSearch;
  const setQuickSearch = externalSearch?.onChange ?? setInternalSearch;
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const [colOptionFilters, setColOptionFilters] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const c of columns) {
      if (c.filterOptions && c.defaultFilterOption) {
        init[c.key] = c.defaultFilterOption;
      }
    }
    return init;
  });
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>({});
  const [openColMenu, setOpenColMenu] = useState<{ key: string; trigger: HTMLButtonElement } | null>(null);
  const colMenuId = useId();
  const colMenuRef = useRef<HTMLDivElement | null>(null);

  const dismissColumnMenu = () => {
    openColMenu?.trigger.focus({ preventScroll: true });
    setOpenColMenu(null);
  };

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols[c.key]),
    [columns, hiddenCols]
  );

  const gridTemplateColumns = useMemo(() => {
    return visibleColumns
      .map((col) => {
        if (col.width) return col.width;
        const minW = col.minWidth ?? 120;
        const fr = col.flex ?? 1;
        return `minmax(${minW}px, ${fr}fr)`;
      })
      .join(" ");
  }, [visibleColumns]);

  const minGridWidth = useMemo(() => {
    return visibleColumns.reduce((sum, col) => {
      if (col.minWidth) return sum + col.minWidth;
      if (col.width && col.width.endsWith("px")) {
        const parsed = parseInt(col.width, 10);
        if (!Number.isNaN(parsed)) return sum + parsed;
      }
      return sum + 120;
    }, 0);
  }, [visibleColumns]);

  const processedRows = useMemo(() => {
    const q = toWesternDigits(quickSearch.trim()).toLowerCase();

    const filtered = data.filter((row, idx) => {
      // Quick search across all columns with accessors
      if (q) {
        const matchesAny = columns.some((col) => {
          if (!col.accessor) return false;
          const v = col.accessor(row, idx);
          return v !== null && v !== undefined && toWesternDigits(String(v)).toLowerCase().includes(q);
        });
        if (!matchesAny) return false;
      }

      // Per-column filters
      for (const col of columns) {
        const textVal = toWesternDigits((colFilters[col.key] || "").trim());
        const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
        const hasOptFilter = Boolean(col.filterOptions && optVal !== (col.defaultFilterOption ?? "all"));

        if (!textVal && !hasOptFilter) continue;

        if (col.filterFn) {
          if (!col.filterFn(row, textVal, optVal)) return false;
        } else if (textVal && col.accessor) {
          const raw = col.accessor(row, idx);
          const str = raw !== null && raw !== undefined ? toWesternDigits(String(raw)).toLowerCase() : "";
          if (!str.includes(textVal.toLowerCase())) return false;
        }
      }

      return true;
    });

    if (!sortCol) return filtered;
    const targetCol = columns.find((c) => c.key === sortCol);
    if (!targetCol || !targetCol.accessor) return filtered;

    return [...filtered].sort((a, b) => {
      const rawA = targetCol.accessor!(a, 0);
      const rawB = targetCol.accessor!(b, 0);
      const valA = typeof rawA === "number" ? rawA : String(rawA ?? "").toLowerCase();
      const valB = typeof rawB === "number" ? rawB : String(rawB ?? "").toLowerCase();
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [data, columns, quickSearch, colFilters, colOptionFilters, sortCol, sortDir]);

  useEffect(() => {
    onFilteredDataChange?.(processedRows);
  }, [processedRows, onFilteredDataChange]);

  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState<{ removed: number; failed: number } | null>(null);
  const eligible = bulkDelete ? processedRows.flatMap((row, index) =>
    bulkDelete.canDelete && !bulkDelete.canDelete(row) ? [] : [{ row, key: rowKey(row, index) }]
  ) : [];
  const checked = eligible.filter(({ key }) => selected.has(key));
  const allChecked = checked.length > 0 && checked.length === eligible.length;

  useEffect(() => {
    setSelected(new Set());
  }, [quickSearch, colFilters, colOptionFilters, data]);

  const [pendingDelete, setPendingDelete] = useState<{ targets: typeof eligible; question: string } | null>(null);

  const requestDelete = (all: boolean) => {
    if (!bulkDelete || deleting) return;
    const targets = all ? eligible : checked;
    const count = formatDigits(targets.length);
    const question = isAr
      ? `حذف ${all ? "كل السجلات المطابقة" : "السجلات المحددة"} (${count})؟ لا يمكن التراجع عن الحذف.`
      : `Delete ${all ? "all matching" : "selected"} records (${count})? This cannot be undone.`;
    if (targets.length) setPendingDelete({ targets, question });
  };

  const confirmDelete = async () => {
    if (!pendingDelete || !bulkDelete || deleting) return;
    const { targets } = pendingDelete;
    setDeleting(true);
    setDeleteResult(null);
    let failed = 0;
    try {
      for (const { row } of targets) {
        try {
          if (!await bulkDelete.remove(row)) failed++;
        } catch {
          failed++;
        }
      }
      setSelected(new Set());
      await bulkDelete.refresh();
      setDeleteResult({ removed: targets.length - failed, failed });
    } finally {
      setPendingDelete(null);
      setDeleting(false);
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = quickSearch.trim() ? 1 : 0;
    for (const col of columns) {
      if ((colFilters[col.key] || "").trim()) count++;
      const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
      if (col.filterOptions && optVal !== (col.defaultFilterOption ?? "all")) count++;
    }
    return count;
  }, [quickSearch, colFilters, colOptionFilters, columns]);

  const clearAllFilters = () => {
    setQuickSearch("");
    setColFilters({});
    const resetOpts: Record<string, string> = {};
    for (const c of columns) {
      if (c.filterOptions && c.defaultFilterOption) {
        resetOpts[c.key] = c.defaultFilterOption;
      }
    }
    setColOptionFilters(resetOpts);
    setSortCol(null);
  };

  const cellPadding =
    density === "compact"
      ? "px-3 py-2 text-xs"
      : density === "comfortable"
        ? "px-4 py-4 text-sm"
        : "px-3.5 py-3 text-xs sm:text-[13px]";

  const getAlignClasses = (align?: DataGridAlign) => {
    if (align === "center") return "justify-center text-center";
    if (align === "end") return "justify-end text-end";
    return "justify-start text-start";
  };

  const tracks = bulkDelete ? `var(--selection-track,) ${gridTemplateColumns}` : gridTemplateColumns;
  const openColumn = visibleColumns.find((col) => col.key === openColMenu?.key);

  useLayoutEffect(() => {
    const menu = colMenuRef.current;
    if (!openColMenu || !menu) return;
    const { trigger } = openColMenu;
    const position = () => {
      const rect = trigger.getBoundingClientRect();
      const gap = 8;
      const below = window.innerHeight - rect.bottom - gap * 2;
      const above = rect.top - gap * 2;
      const flip = below < menu.scrollHeight + 2 && above > below;
      menu.style.maxHeight = `${Math.max(0, flip ? above : below)}px`;
      const left = rect.left + (rect.width - menu.offsetWidth) / 2;
      menu.style.left = `${Math.max(gap, Math.min(left, window.innerWidth - menu.offsetWidth - gap))}px`;
      menu.style.top = `${flip ? rect.top - gap - menu.offsetHeight : rect.bottom + gap}px`;
    };
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !menu.contains(event.target) && !trigger.contains(event.target)) {
        setOpenColMenu(null);
      }
    };
    position();
    menu.querySelector("input")?.focus({ preventScroll: true });
    const observer = new ResizeObserver(position);
    observer.observe(menu);
    observer.observe(trigger);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setOpenColMenu(null);
    });
    visibility.observe(trigger);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("focusin", closeOutside, true);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("focusin", closeOutside, true);
    };
  }, [openColMenu]);

  const renderColumnFilters = (col: DataGridColumn<T>) => {
    const isSorted = sortCol === col.key;
    const canSort = col.sortable !== false && Boolean(col.accessor);
    const filterText = colFilters[col.key] || "";
    const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
    const isFiltered = Boolean(filterText.trim()) ||
      Boolean(col.filterOptions && optVal !== (col.defaultFilterOption ?? "all"));

    return (
      <div
        ref={colMenuRef}
        dir={direction}
        id={colMenuId}
        role="dialog"
        aria-labelledby={`${colMenuId}-title`}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            dismissColumnMenu();
          }
        }}
        className="no-print fixed z-[100] w-72 max-w-[calc(100vw-16px)] overflow-y-auto space-y-2 rounded-2xl shadow-xl text-[var(--shell-text)] border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-3 text-start text-xs"
      >
        <div className="flex items-center justify-between border-b border-[var(--shell-border)] pb-1.5">
          <span id={`${colMenuId}-title`} className="min-w-0 break-words font-semibold text-[var(--shell-text)]">
            {col.headerLabel ||
              (typeof col.header === "string" ? col.header : col.key)}
          </span>
          <button
            type="button"
            onClick={dismissColumnMenu}
            aria-label={isAr ? "إغلاق" : "Close"}
            className="ms-2 shrink-0 rounded p-1.5 hover:bg-[var(--shell-hover)] text-[var(--shell-text-muted)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {canSort && (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => {
                setSortCol(col.key);
                setSortDir("asc");
                dismissColumnMenu();
              }}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium ${
                isSorted && sortDir === "asc"
                  ? "border-indigo-500 bg-indigo-600 text-white"
                  : "border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
              }`}
            >
              <ArrowUp className="h-3 w-3 shrink-0" /> {isAr ? "تصاعدي" : "Ascending"}
            </button>
            <button
              type="button"
              onClick={() => {
                setSortCol(col.key);
                setSortDir("desc");
                dismissColumnMenu();
              }}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium ${
                isSorted && sortDir === "desc"
                  ? "border-indigo-500 bg-indigo-600 text-white"
                  : "border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
              }`}
            >
              <ArrowDown className="h-3 w-3 shrink-0" /> {isAr ? "تنازلي" : "Descending"}
            </button>
          </div>
        )}

        <input
          type="text"
          value={filterText}
          onChange={(e) => {
            setColFilters((prev) => ({
              ...prev,
              [col.key]: e.target.value,
            }));
          }}
          placeholder={
            isAr ? "تصفية القيم..." : "Filter column..."
          }
          aria-label={isAr ? "تصفية القيم" : "Filter column"}
          className="app-shell-bare-input w-full rounded-lg border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-2.5 py-1.5 text-xs text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
        />

        {col.filterOptions && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {col.filterOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setColOptionFilters((prev) => ({
                    ...prev,
                    [col.key]: opt.value,
                  }));
                }}
                aria-pressed={optVal === opt.value}
                className={`flex-1 px-2 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  optVal === opt.value
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : "border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {(isFiltered || isSorted) && (
          <button
            type="button"
            onClick={() => {
              setColFilters((prev) => ({ ...prev, [col.key]: "" }));
              if (col.filterOptions) {
                setColOptionFilters((prev) => ({
                  ...prev,
                  [col.key]: col.defaultFilterOption ?? "all",
                }));
              }
              if (isSorted) setSortCol(null);
              dismissColumnMenu();
            }}
            className="w-full py-1 rounded-lg text-[11px] font-medium text-red-400 hover:bg-red-500/10"
          >
            {isAr ? "مسح" : "Clear"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div dir={direction} className={cn("space-y-3", className)}>
      {pendingDelete && (
        <DeleteDialog
          open
          title={isAr ? "تأكيد الحذف" : "Confirm deletion"}
          description={pendingDelete.question}
          busy={deleting}
          onClose={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
      {/* DataGrid toolbar */}
      {(searchable || bulkDelete || toolbarActions || activeFilterCount > 0 || sortCol) && (
        <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-2.5">
          <div className={cn("flex flex-wrap items-center gap-1.5 flex-1 min-w-0", bulkDelete && !isAr && "justify-end")}>
            {searchable && (
              <div className={cn("relative flex-1 min-w-[180px] max-w-xs", bulkDelete && "mr-auto", bulkDelete && (isAr ? "order-last" : "order-first"))}>
                <Search className="h-3.5 w-3.5 text-[var(--shell-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => {
                    setQuickSearch(e.target.value);
                  }}
                  placeholder={
                    searchPlaceholder ||
                    (isAr ? "بحث سريع في الشبكة..." : "Quick filter grid...")
                  }
                  className="app-shell-bare-input w-full h-9 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] ps-9 pe-7 text-xs text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)] focus:outline-none focus:border-indigo-500"
                />
                {searchValue && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickSearch("");
                    }}
                    className="absolute top-1/2 -translate-y-1/2 end-2 p-0.5 rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {bulkDelete && (
              <div className={cn("flex flex-wrap items-center gap-1.5 text-xs font-medium", isAr ? "order-first justify-start" : "order-last justify-end")}>
                <button
                  type="button"
                  disabled={deleting || loading || !checked.length}
                  onClick={() => requestDelete(false)}
                  className="min-h-9 rounded-lg bg-red-600 px-2.5 py-1.5 font-medium text-white disabled:opacity-40"
                >
                  {isAr ? "حذف المحدد" : "Delete selected"}
                </button>
                <button
                  type="button"
                  disabled={deleting || loading || !eligible.length}
                  onClick={() => requestDelete(true)}
                  className="min-h-9 rounded-lg border border-red-500/40 px-2.5 py-1.5 text-red-400 light:text-red-700 disabled:opacity-40"
                >
                  {isAr ? "حذف الكل" : "Delete all"}
                </button>
              </div>
            )}

            {bulkDelete && (
              <span role="status" className={cn("empty:hidden text-xs font-medium", !isAr && "order-first")}>
                {deleting ? (isAr ? "جارٍ الحذف…" : "Deleting…") : deleteResult && (
                  <>
                    {deleteResult.removed > 0 && (
                      <span className="status-success">{isAr ? "تم حذف" : "Deleted"} {formatDigits(deleteResult.removed)}</span>
                    )}
                    {deleteResult.failed > 0 && (
                      <span className="text-red-400 light:text-red-700">
                        {deleteResult.removed > 0 && " · "}
                        {isAr ? "تعذر حذف" : "Failed to delete"} {formatDigits(deleteResult.failed)}
                      </span>
                    )}
                  </>
                )}
              </span>
            )}

            {(activeFilterCount > 0 || sortCol) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className={cn(bulkDelete && !isAr && "order-first", "inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-400 hover:bg-red-500/15 transition-colors")}
              >
                <X className="h-3 w-3" />
                <span>{isAr ? "مسح الفلاتر" : "Reset Grid"}</span>
              </button>
            )}
          </div>

          {toolbarActions && (
            <div className="flex items-center gap-1.5">{toolbarActions}</div>
          )}
        </div>
      )}

      {openColumn && createPortal(renderColumnFilters(openColumn), document.body)}

      {/* Main DataGrid Viewport — scrollable within full page height */}
      <div
        id={printId}
        role={viewportLabel ? "region" : undefined}
        aria-label={viewportLabel}
        tabIndex={viewportLabel ? 0 : undefined}
        className={cn(
          "data-grid-viewport shell-scroll print:max-h-none print:overflow-visible print:border-0",
          cardsOnSmallScreens
            ? "lg:max-h-[calc(100dvh-260px)] lg:overflow-auto lg:border lg:border-[var(--data-grid-border)] lg:bg-[var(--shell-elevated)]"
            : "max-h-[calc(100dvh-260px)] overflow-auto border border-[var(--data-grid-border)] bg-[var(--shell-elevated)]",
          viewportClassName,
        )}
        style={{
          WebkitPrintColorAdjust: "exact",
          printColorAdjust: "exact",
        }}
      >
        {printHeader && printHeader(processedRows)}

        <div
          role="grid"
          style={{ "--table-min-width": `${minGridWidth + (bulkDelete ? 44 : 0)}px` } as React.CSSProperties}
          className={`w-full [--selection-track:44px] print:[--selection-track:initial] print:!min-w-0 ${
            cardsOnSmallScreens ? "lg:min-w-[var(--table-min-width)]" : "min-w-[var(--table-min-width)]"
          }`}
        >
          {/* Sticky Column Header Row */}
          <div
            role="row"
            style={{ gridTemplateColumns: tracks }}
            className={`sticky top-0 z-20 items-stretch border-b border-[var(--data-grid-border)] bg-[var(--data-grid-header)] select-none print:static ${
              cardsOnSmallScreens ? (bulkDelete ? "flex lg:grid" : "hidden lg:grid print:!grid") : "grid"
            }`}
          >
            {bulkDelete && (
              <div role="columnheader" className="no-print flex items-stretch">
                <label
                  className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 px-3 text-xs font-medium"
                  title={isAr ? "تحديد الكل" : "Select all"}
                >
                  <input
                    type="checkbox"
                    checked={allChecked}
                    ref={(input) => { if (input) input.indeterminate = checked.length > 0 && !allChecked; }}
                    disabled={deleting || loading || !eligible.length}
                    onChange={() => setSelected(new Set(allChecked ? [] : eligible.map(({ key }) => key)))}
                  />
                  <span className={cardsOnSmallScreens ? "lg:sr-only" : "sr-only"}>
                    {isAr ? "تحديد الكل" : "Select all"}
                  </span>
                </label>
              </div>
            )}
            {visibleColumns.map((col) => {
              const isSorted = sortCol === col.key;
              const filterText = colFilters[col.key] || "";
              const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
              const isFiltered =
                Boolean(filterText.trim()) ||
                Boolean(col.filterOptions && optVal !== (col.defaultFilterOption ?? "all"));
              const isMenuOpen = openColMenu?.key === col.key;
              const canSort = col.sortable !== false && Boolean(col.accessor);
              const canFilter = col.filterable !== false && Boolean(col.accessor || col.filterFn);

              const handleHeaderSort = () => {
                if (!canSort) return;
                if (sortCol !== col.key) {
                  setSortCol(col.key);
                  setSortDir("asc");
                } else if (sortDir === "asc") {
                  setSortDir("desc");
                } else {
                  setSortCol(null);
                }
              };

              return (
                <div
                  key={col.key}
                  role="columnheader"
                  aria-sort={
                    isSorted ? (sortDir === "asc" ? "ascending" : "descending") : "none"
                  }
                  className={`group relative ${cardsOnSmallScreens ? "hidden lg:flex print:!flex" : "flex"} min-w-0 items-center gap-1.5 border-e border-[var(--data-grid-border)] px-3.5 last:border-e-0 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--shell-text-secondary)] ${getAlignClasses(
                    col.align
                  )} ${col.noPrint ? "no-print" : ""}`}
                >
                  <button
                    type="button"
                    disabled={!canSort}
                    onClick={handleHeaderSort}
                    className={`inline-flex min-w-0 items-center gap-1.5 leading-tight [text-align:inherit] ${
                      canSort
                        ? "cursor-pointer hover:text-[var(--shell-text)]"
                        : "cursor-default"
                    } ${isSorted ? "text-indigo-400 light:text-indigo-600" : ""}`}
                  >
                    <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">{col.header}</span>
                    {canSort && (
                      <span className="no-print inline-flex shrink-0">
                        {isSorted ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5 text-indigo-400 light:text-indigo-600" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-indigo-400 light:text-indigo-600" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-0 group-hover:opacity-60 group-focus-within:opacity-60 dark:opacity-100 transition-opacity" />
                        )}
                      </span>
                    )}
                  </button>

                  {canFilter && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenColMenu(isMenuOpen ? null : { key: col.key, trigger: e.currentTarget });
                      }}
                      className={`no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors sm:h-6 sm:w-6 ${
                        isFiltered || isMenuOpen
                          ? "opacity-100 text-indigo-400 light:text-indigo-600 bg-indigo-500/15"
                          : "opacity-70 hover:opacity-100 focus-visible:opacity-100 text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)]"
                      }`}
                      aria-haspopup="dialog"
                      aria-expanded={isMenuOpen}
                      aria-controls={isMenuOpen ? colMenuId : undefined}
                      title={isAr ? "تصفية وترتيب" : "Filter & Sort"}
                    >
                      <Filter className="h-3 w-3" />
                    </button>
                  )}


                </div>
              );
            })}
          </div>

          {/* DataGrid Body Rows */}
          <div
            role="rowgroup"
            className={cardsOnSmallScreens
              ? "space-y-3 lg:space-y-0 lg:divide-y lg:divide-[var(--data-grid-border)] print:!space-y-0"
              : "divide-y divide-[var(--data-grid-border)]"}
          >
            {loading ? (
              <div className="px-4 py-12 text-center text-sm text-[var(--shell-text-muted)]">
                {loadingMessage || (isAr ? "جاري التحميل..." : "Loading records...")}
              </div>
            ) : processedRows.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-[var(--shell-text-muted)]">
                {emptyMessage ||
                  (isAr
                    ? "لا توجد سجلات مطابقة للبحث الحالي."
                    : "No records match the current filters.")}
              </div>
            ) : (
              processedRows.map((row, idx) => {
                const key = rowKey(row, idx);
                const extraClass = rowClassName ? rowClassName(row, idx) : "";

                return (
                  <div
                    key={rowKey(row, idx)}
                    role="row"
                    style={{ "--table-columns": tracks } as React.CSSProperties}
                    onClick={() => onRowClick?.(row)}
                    className={`grid items-stretch transition-colors ${
                      cardsOnSmallScreens
                        ? "grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-[var(--data-grid-border)] p-3 lg:gap-0 lg:rounded-none lg:border-0 lg:p-0 lg:[grid-template-columns:var(--table-columns)] print:!gap-0 print:!border-0 print:!p-0 print:![grid-template-columns:var(--table-columns)]"
                        : "[grid-template-columns:var(--table-columns)]"
                    } ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${
                      extraClass ||
                      "hover:bg-[var(--shell-hover)] text-[var(--shell-text)]"
                    }`}
                  >
                    {bulkDelete && (
                      <label
                        className="no-print flex min-h-10 items-center justify-center"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={isAr ? `تحديد السجل ${formatDigits(key)}` : `Select record ${key}`}
                          disabled={deleting || bulkDelete.canDelete?.(row) === false}
                          checked={selected.has(key)}
                          onChange={() => setSelected((previous) => {
                            const next = new Set(previous);
                            if (next.has(key)) next.delete(key);
                            else next.add(key);
                            return next;
                          })}
                        />
                      </label>
                    )}
                    {visibleColumns.map((col) => (
                      <div
                        key={col.key}
                        role="gridcell"
                        className={`min-w-0 ${cardsOnSmallScreens
                          ? "max-lg:px-0 max-lg:py-0 lg:flex lg:items-center lg:border-e lg:border-[var(--data-grid-border)] lg:last:border-e-0 print:!flex print:items-center"
                          : "flex items-center border-e border-[var(--data-grid-border)] last:border-e-0"
                        } ${cellPadding} ${getAlignClasses(col.align)} ${col.noPrint ? "no-print" : ""}`}
                      >
                        {cardsOnSmallScreens && (
                          <div className="mb-1 text-xs font-medium text-[var(--shell-text-muted)] lg:hidden print:!hidden">
                            {col.headerLabel ?? col.header}
                          </div>
                        )}
                        <div className="min-w-0 max-w-full truncate">
                          {col.render(row, idx)}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DataGrid;
