import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wrench,
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Trash2,
  Pencil,
  Search,
  Filter,
  Flame,
  X,
  Save,
} from "lucide-react";
import Button from "./components/ui/Button";
import Input from "./components/ui/Input";
import Label from "./components/ui/Label";
import DataGrid, { type DataGridColumn } from "./components/ui/DataGrid";
import Dialog, {
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./components/ui/Dialog";
import {
  fetchMaintenanceLogs,
  createMaintenanceLog,
  updateMaintenanceLog,
  deleteMaintenanceLog,
  MaintenanceLog,
  load,
  DataRecord,
} from "./DataHandle/storage";
import { useLanguage } from "./context/LanguageContext";

export default function Maintenance() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Under Maintenance" | "Repaired / Fixed">("ALL");

  // Modal State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<MaintenanceLog | null>(null);

  // Form State
  const [deviceName, setDeviceName] = useState("");
  const [cost, setCost] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"Under Maintenance" | "Repaired / Fixed">("Under Maintenance");

  const loadData = async () => {
    try {
      setLoading(true);
      setLogs(await fetchMaintenanceLogs());
    } catch (err) {
      console.error("Failed to load maintenance logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNewModal = () => {
    setEditingLog(null);
    setDeviceName("");
    setCost("0");
    setDescription("");
    setStatus("Under Maintenance");
    setDialogOpen(true);
  };

  const openEditModal = (log: MaintenanceLog) => {
    setEditingLog(log);
    setDeviceName(log.deviceName);
    setCost(String(log.cost || 0));
    setDescription(log.description || "");
    setStatus(log.status);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceName.trim()) return;

    const numCost = parseFloat(cost) || 0;
    try {
      if (editingLog) {
        await updateMaintenanceLog(editingLog.id, {
          deviceName: deviceName.trim(),
          cost: numCost,
          description: description.trim(),
          status,
        });
      } else {
        await createMaintenanceLog({
          deviceName: deviceName.trim(),
          cost: numCost,
          description: description.trim(),
          status,
        });
      }
      setDialogOpen(false);
      loadData();
    } catch (err) {
      console.error("Failed to save maintenance log:", err);
    }
  };

  const [confirmDeleteLog, setConfirmDeleteLog] = useState<MaintenanceLog | null>(null);

  const handleDelete = async (id: number) => {
    try {
      await deleteMaintenanceLog(id);
      setConfirmDeleteLog(null);
      loadData();
    } catch (err) {
      console.error("Failed to delete maintenance log:", err);
    }
  };

  const handleToggleStatus = async (log: MaintenanceLog) => {
    const newStatus = log.status === "Under Maintenance" ? "Repaired / Fixed" : "Under Maintenance";
    try {
      await updateMaintenanceLog(log.id, {
        deviceName: log.deviceName,
        cost: log.cost,
        description: log.description,
        status: newStatus,
      });
      loadData();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchSearch =
        log.deviceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (log.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === "ALL" || log.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [logs, searchQuery, statusFilter]);

  // Statistics
  const activeDownCount = useMemo(() => {
    return logs.filter((l) => l.status === "Under Maintenance").length;
  }, [logs]);

  const totalExpense = useMemo(() => {
    return logs.reduce((acc, l) => acc + (l.cost || 0), 0);
  }, [logs]);

  const repairedCount = useMemo(() => {
    return logs.filter((l) => l.status === "Repaired / Fixed").length;
  }, [logs]);

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white light:text-slate-900 tracking-tight">
              {t("maintTitle")}
            </h1>
            <p className="text-xs text-slate-400 light:text-slate-500">
              {t("maintSub")}
            </p>
          </div>
        </div>

        <Button
          onClick={openNewModal}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold text-sm transition-colors shrink-0 border border-amber-400/30"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t("logMaint")}</span>
        </Button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Devices Down Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="staff-dashboard-metric"
          data-tone="amber"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[var(--staff-label)] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" /> {t("devicesDown")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {t("outOfService")}
            </span>
          </div>
          <div className="text-2xl font-bold text-[var(--shell-text)] tracking-tight my-1 tabular-nums">
            {activeDownCount} <span className="text-xs font-normal text-[var(--staff-muted)]">{t("activeCount")}</span>
          </div>
        </motion.div>

        {/* Total Expense Card (Subtracted from Profit) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="staff-dashboard-metric"
          data-tone="red"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[var(--staff-label)] flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-red-400" /> {t("totalExpenses")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/30">
              {t("profitDeducted")}
            </span>
          </div>
          <div className="text-2xl font-bold text-red-400 tracking-tight my-1 tabular-nums">
            EGP {totalExpense.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-[var(--staff-muted)]">Automatically subtracted from Gross Profit</p>
        </motion.div>

        {/* Repaired / Fixed Devices Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="staff-dashboard-metric"
          data-tone="emerald"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[var(--staff-label)] flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-slate-400" /> {t("fixedRestored")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/20 text-slate-300 border border-slate-500/30">
              {t("ready")}
            </span>
          </div>
          <div className="text-2xl font-bold text-[var(--shell-text)] tracking-tight my-1 tabular-nums">
            {repairedCount} <span className="text-xs font-normal text-[var(--staff-muted)]">{t("activeCount")}</span>
          </div>
        </motion.div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 light:bg-white p-4 rounded-xl border border-white/10 light:border-slate-300 shadow-sm">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 light:text-slate-500" />
          <input
            type="text"
            placeholder={t("searchMaintPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-800/80 light:bg-slate-50 border border-white/10 light:border-slate-300 rounded-xl text-xs text-white light:text-slate-900 placeholder-slate-400 light:placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 light:text-slate-500" />
          <button
            onClick={() => setStatusFilter("ALL")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
              statusFilter === "ALL"
                ? "bg-amber-500 text-slate-950 border-amber-400"
                : "bg-slate-800 light:bg-slate-100 text-slate-300 light:text-slate-800 border-white/10 light:border-slate-300 hover:bg-slate-700 light:hover:bg-slate-200"
            }`}
          >
            {t("filterAll")} ({logs.length})
          </button>

          <button
            onClick={() => setStatusFilter("Under Maintenance")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
              statusFilter === "Under Maintenance"
                ? "bg-amber-500 text-slate-950 border-amber-400"
                : "bg-slate-800 light:bg-amber-50 text-amber-400 light:text-amber-800 border-white/10 light:border-amber-300 hover:bg-slate-700 light:hover:bg-amber-100"
            }`}
          >
             {t("filterDown")} ({activeDownCount})
          </button>

          <button
            onClick={() => setStatusFilter("Repaired / Fixed")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
              statusFilter === "Repaired / Fixed"
                ? "bg-indigo-600 text-white border-indigo-500"
                : "bg-slate-800 light:bg-slate-50 text-slate-400 light:text-slate-800 border-white/10 light:border-slate-300 hover:bg-slate-700 light:hover:bg-slate-100"
            }`}
          >
             {t("filterFixed")} ({repairedCount})
          </button>
        </div>
      </div>

      {/* Maintenance Records DataGrid */}
      <DataGrid<MaintenanceLog>
        data={filteredLogs}
        rowKey={(log) => log.id}
        loading={loading}
        loadingMessage={t("loadingMaintLogs")}
        emptyMessage={t("noMaintLogs")}
        searchable={false}
        defaultPageSize={15}
        columns={[
          {
            key: "device",
            header: t("colStationDevice"),
            headerLabel: t("colStationDevice"),
            minWidth: 160,
            flex: 1.2,
            accessor: (log) => log.deviceName || "",
            render: (log) => {
              const isDown = log.status === "Under Maintenance";
              return (
                <div className="font-bold text-[var(--shell-text)] flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      isDown ? "bg-amber-500 animate-ping" : "bg-indigo-500"
                    }`}
                  />
                  <span className="truncate">{log.deviceName}</span>
                </div>
              );
            },
          },
          {
            key: "status",
            header: t("colStatus"),
            headerLabel: t("colStatus"),
            minWidth: 165,
            flex: 1.1,
            accessor: (log) => log.status || "",
            render: (log) => {
              const isDown = log.status === "Under Maintenance";
              return (
                <button
                  type="button"
                  onClick={() => handleToggleStatus(log)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors inline-flex items-center gap-1 ${
                    isDown
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
                      : "bg-indigo-500/15 text-indigo-300 light:text-indigo-700 border-indigo-500/35 hover:bg-indigo-500/25"
                  }`}
                  title="Click to toggle status"
                >
                  {isDown ? (
                    <>
                      <AlertTriangle className="w-3 h-3" />
                      <span>{t("downForMaint")}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-3 h-3" />
                      <span>{t("fixedReady")}</span>
                    </>
                  )}
                </button>
              );
            },
          },
          {
            key: "issue",
            header: t("colRepairIssue"),
            headerLabel: t("colRepairIssue"),
            minWidth: 200,
            flex: 1.8,
            accessor: (log) => log.description || "",
            render: (log) => (
              <span className="text-[var(--shell-text-secondary)] truncate block">
                {log.description || "—"}
              </span>
            ),
          },
          {
            key: "cost",
            header: t("colCostEgp"),
            headerLabel: t("colCostEgp"),
            minWidth: 120,
            flex: 0.9,
            accessor: (log) => Number(log.cost || 0),
            render: (log) => (
              <span className="font-extrabold text-red-400 tabular-nums whitespace-nowrap">
                - EGP {Number(log.cost || 0).toFixed(2)}
              </span>
            ),
          },
          {
            key: "loggedDate",
            header: t("colLoggedDate"),
            headerLabel: t("colLoggedDate"),
            minWidth: 125,
            flex: 0.95,
            accessor: (log) => log.createdAt || "",
            render: (log) => (
              <span className="text-[var(--shell-text-muted)] font-mono text-xs">
                {log.createdAt ? log.createdAt.substring(0, 10) : "—"}
              </span>
            ),
          },
          {
            key: "actions",
            header: t("colActions"),
            headerLabel: t("colActions"),
            width: "96px",
            minWidth: 96,
            align: "center",
            sortable: false,
            filterable: false,
            hideable: false,
            render: (log) => (
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(log)}
                  className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 light:text-indigo-700 hover:bg-indigo-500/25 border border-indigo-500/30 transition-colors"
                  title="Edit Record"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteLog(log)}
                  className="p-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30 transition-colors"
                  title="Delete Record"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Log / Edit Maintenance Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-400" />
            <span>{editingLog ? "Edit Maintenance Log" : "Log Device Maintenance / Repair"}</span>
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-xs">
            Log maintenance and expenses for repair-center equipment.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 py-2">
          {/* Station / Device Selection */}
          <div className="space-y-1">
            <Label htmlFor="equipment-name" className="text-slate-200 text-xs font-semibold">{t("colStationDevice")}</Label>
            <input
              id="equipment-name"
              value={deviceName}
              onChange={(event) => setDeviceName(event.target.value)}
              placeholder="e.g. Soldering station"
              className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-xl text-white text-xs"
              required
            />
          </div>

          {/* Status Selection */}
          <div className="space-y-1">
            <Label className="text-slate-200 text-xs font-semibold">Current Device Status</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStatus("Under Maintenance")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  status === "Under Maintenance"
                    ? "bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20"
                    : "bg-slate-800 text-amber-400 border-white/10 hover:bg-slate-700"
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Down for Maintenance</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus("Repaired / Fixed")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  status === "Repaired / Fixed"
                    ? "bg-indigo-600 text-white border-indigo-500 shadow-md shadow-slate-500/20"
                    : "bg-slate-800 text-slate-400 border-white/10 hover:bg-slate-700"
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>Repaired & Ready</span>
              </button>
            </div>
          </div>

          {/* Cost */}
          <div className="space-y-1">
            <Label className="text-slate-200 text-xs font-semibold">Repair / Maintenance Cost (EGP)</Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              placeholder="e.g. 250"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              className="bg-slate-800 border-white/10 text-white text-xs"
              required
            />
            <p className="text-[11px] text-red-400">This amount will be subtracted from profits.</p>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <Label className="text-slate-200 text-xs font-semibold">Repair Details / Issue Notes</Label>
            <textarea
              rows={3}
              placeholder="e.g. Controller R2 button replaced, HDMI port repaired"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDialogOpen(false)}
              className="px-4 py-2 text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Save Record</span>
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Maintenance Confirmation Dialog */}
      <Dialog
        open={Boolean(confirmDeleteLog)}
        onOpenChange={(v) => {
          if (!v) setConfirmDeleteLog(null);
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-400">
            <Trash2 className="w-5 h-5" />
            <span>Confirm Delete</span>
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to delete the maintenance record for{" "}
            <strong className="text-[var(--shell-text)]">
              {confirmDeleteLog?.deviceName}
            </strong>
            ?
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-end gap-2 pt-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setConfirmDeleteLog(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => confirmDeleteLog && handleDelete(confirmDeleteLog.id)}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
