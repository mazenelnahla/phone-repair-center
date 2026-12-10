import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Filter,
  Search,
  X,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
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
  /** Optional segmented filter options inside column popover (e.g. All / Active / Completed) */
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
  searchPlaceholder?: string;
  defaultDensity?: DataGridDensity;
  toolbarActions?: React.ReactNode;
  /** Optional print container ID & print header */
  printId?: string;
  printHeader?: (filteredRows: T[]) => React.ReactNode;
  onFilteredDataChange?: (rows: T[]) => void;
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
  searchPlaceholder,
  defaultDensity = "standard",
  toolbarActions,
  printId,
  printHeader,
  onFilteredDataChange,
  cardsOnSmallScreens = false,
  className,
  viewportClassName,
  viewportLabel,
}: DataGridProps<T>) {
  const { isRtl: isAr } = useLanguage();
  const direction = isAr ? "rtl" : "ltr";

  const density = defaultDensity;
  const [quickSearch, setQuickSearch] = useState("");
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
  const gridViewportRef = useRef<HTMLDivElement | null>(null);
  const colMenuRef = useRef<HTMLDivElement | null>(null);

  const dismissColumnMenu = () => {
    openColMenu?.trigger.focus({ preventScroll: true });
    setOpenColMenu(null);
  };

  useLayoutEffect(() => {
    const menu = colMenuRef.current;
    const gridViewport = gridViewportRef.current;
    if (!openColMenu || !menu || !gridViewport) return;

    const { trigger } = openColMenu;
    const visualViewport = window.visualViewport;

    const positionMenu = () => {
      const anchor = trigger.getBoundingClientRect();
      const grid = gridViewport.getBoundingClientRect();
      const viewLeft = visualViewport?.offsetLeft ?? 0;
      const viewTop = visualViewport?.offsetTop ?? 0;
      const viewRight = viewLeft + (visualViewport?.width ?? window.innerWidth);
      const viewBottom = viewTop + (visualViewport?.height ?? window.innerHeight);
      if (
        !trigger.isConnected ||
        anchor.right <= Math.max(grid.left, viewLeft) ||
        anchor.left >= Math.min(grid.right, viewRight) ||
        anchor.bottom <= Math.max(grid.top, viewTop) ||
        anchor.top >= Math.min(grid.bottom, viewBottom)
      ) {
        setOpenColMenu(null);
        return;
      }

      const gutter = 8;
      const width = Math.max(0, Math.min(256, viewRight - viewLeft - gutter * 2));
      const desiredLeft = isAr ? anchor.right - width : anchor.left;
      const left = Math.max(viewLeft + gutter, Math.min(desiredLeft, viewRight - width - gutter));
      const below = viewBottom - anchor.bottom - gutter * 2;
      const above = anchor.top - viewTop - gutter * 2;
      const openAbove = below < menu.scrollHeight && above > below;

      menu.style.width = `${width}px`;
      menu.style.left = `${left}px`;
      menu.style.maxHeight = `${Math.max(0, openAbove ? above : below)}px`;
      menu.style.top = openAbove ? "auto" : `${anchor.bottom + gutter}px`;
      menu.style.bottom = openAbove ? `${window.innerHeight - anchor.top + gutter}px` : "auto";
    };

    const handleOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !menu.contains(target) && !trigger.contains(target)) {
        setOpenColMenu(null);
      }
    };

    menu.style.width = "256px";
    positionMenu();
    menu.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("focusin", handleOutside);
    window.addEventListener("scroll", positionMenu, true);
    window.addEventListener("resize", positionMenu);
    visualViewport?.addEventListener("resize", positionMenu);
    visualViewport?.addEventListener("scroll", positionMenu);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("focusin", handleOutside);
      window.removeEventListener("scroll", positionMenu, true);
      window.removeEventListener("resize", positionMenu);
      visualViewport?.removeEventListener("resize", positionMenu);
      visualViewport?.removeEventListener("scroll", positionMenu);
    };
  }, [openColMenu, isAr]);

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
    const q = quickSearch.trim().toLowerCase();

    const filtered = data.filter((row, idx) => {
      // Quick search across all columns with accessors
      if (q) {
        const matchesAny = columns.some((col) => {
          if (!col.accessor) return false;
          const v = col.accessor(row, idx);
          return v !== null && v !== undefined && String(v).toLowerCase().includes(q);
        });
        if (!matchesAny) return false;
      }

      // Per-column filters
      for (const col of columns) {
        const textVal = (colFilters[col.key] || "").trim();
        const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
        const hasOptFilter = Boolean(col.filterOptions && optVal !== (col.defaultFilterOption ?? "all"));

        if (!textVal && !hasOptFilter) continue;

        if (col.filterFn) {
          if (!col.filterFn(row, textVal, optVal)) return false;
        } else if (textVal && col.accessor) {
          const raw = col.accessor(row, idx);
          const str = raw !== null && raw !== undefined ? String(raw).toLowerCase() : "";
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

  return (
    <div dir={direction} className={cn("space-y-3", className)}>
      {/* DataGrid Toolbar (only shown when searchable, toolbarActions, or active filters/sort) */}
      {(searchable || toolbarActions || activeFilterCount > 0 || sortCol) && (
        <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
            {searchable && (
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="h-3.5 w-3.5 text-[var(--shell-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => {
                    setQuickSearch(e.target.value);
                  }}
                  placeholder={
                    searchPlaceholder ||
                    (isAr ? "بحث سريع في الشبكة..." : "Quick filter grid...")
                  }
                  className="app-shell-bare-input w-full h-9 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] ps-9 pe-7 text-xs text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)] focus:outline-none focus:border-indigo-500"
                />
                {quickSearch && (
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

            {(activeFilterCount > 0 || sortCol) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-400 hover:bg-red-500/15 transition-colors"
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

      {/* Scrollable grid viewport */}
      <div
        id={printId}
        ref={gridViewportRef}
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
          style={{ "--table-min-width": `${minGridWidth}px` } as React.CSSProperties}
          className={`w-full print:!min-w-0 ${
            cardsOnSmallScreens ? "lg:min-w-[var(--table-min-width)]" : "min-w-[var(--table-min-width)]"
          }`}
        >
          {/* Sticky Column Header Row */}
          <div
            role="row"
            style={{ gridTemplateColumns }}
            className={`sticky top-0 z-20 items-stretch border-b border-[var(--data-grid-border)] bg-[var(--data-grid-header)] select-none print:static ${
              cardsOnSmallScreens ? "hidden lg:grid print:!grid" : "grid"
            }`}
          >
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
                  className={`group relative flex min-w-0 items-center gap-1.5 border-e border-[var(--data-grid-border)] px-3.5 last:border-e-0 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--shell-text-secondary)] ${getAlignClasses(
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
                          : "opacity-70 hover:opacity-100 focus-visible:opacity-100 dark:opacity-100 text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)]"
                      }`}
                      aria-expanded={isMenuOpen}
                      aria-controls={isMenuOpen ? colMenuId : undefined}
                      aria-haspopup="dialog"
                      title={isAr ? "تصفية وترتيب" : "Filter & Sort"}
                    >
                      <Filter className="h-3 w-3" />
                    </button>
                  )}

                  {isMenuOpen && createPortal(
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
                      onClick={(e) => e.stopPropagation()}
                      className="app-shell-popover no-print fixed z-50 space-y-2 overflow-y-auto overscroll-contain rounded-xl p-2.5 text-start text-xs font-normal normal-case tracking-normal"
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
                            setOpenColMenu(null);
                          }}
                          className="w-full py-1 rounded-lg text-[11px] font-medium text-red-400 hover:bg-red-500/10"
                        >
                          {isAr ? "مسح" : "Clear"}
                        </button>
                      )}
                    </div>,
                    document.body,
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
                const extraClass = rowClassName ? rowClassName(row, idx) : "";

                return (
                  <div
                    key={rowKey(row, idx)}
                    role="row"
                    style={{ "--table-columns": gridTemplateColumns } as React.CSSProperties}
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
