import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "./context/LanguageContext";
import DataGrid from "./components/ui/DataGrid";
import {
  Users,
  UserPlus,
  Shield,
  Trash2,
  Edit3,
  Search,
  X,
  Check,
  AlertTriangle,
} from "./components/ui/Icons";

interface StaffUser {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean | number;
  createdAt?: string;
}

export default function UsersManagement() {
  const { language, t } = useLanguage();
  const isAr = language === "ar";

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<StaffUser | null>(null);

  const currentUserId = Number(localStorage.getItem("user_id") || 0);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      if (!res.ok) throw new Error("Failed to fetch users");
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openCreate = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setPassword("");
    setIsAdmin(false);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (u: StaffUser) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPassword("");
    setIsAdmin(Boolean(u.isAdmin));
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError(isAr ? "الاسم واسم المستخدم أو البريد الإلكتروني مطلوبان" : "Name and username or email are required");
      return;
    }
    if (!editingUser && !password.trim()) {
      setError(isAr ? "كلمة المرور مطلوبة للمستخدم الجديد" : "Password is required for new user");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
      const method = editingUser ? "PUT" : "POST";
      const body: Record<string, any> = {
        name: name.trim(),
        email: email.trim(),
        isAdmin,
      };
      if (password.trim()) body.password = password.trim();

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save user");
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || "Failed to save user");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAdmin = async (u: StaffUser) => {
    try {
      const res = await fetch(`/api/users/${u.id}/role`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAdmin: !Boolean(u.isAdmin) }),
      });
      if (res.ok) {
        fetchUsers();
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteTarget(null);
        fetchUsers();
      }
    } catch {
      // ignore
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isAr ? "إدارة الموظفين والمديرين" : "Staff & Users Management"}
          </h1>
          <p className="text-sm text-[var(--shell-text-muted)] mt-1">
            {isAr
              ? "إدارة حسابات الموظفين وصلاحيات المديرين"
              : "Manage staff accounts and administrator permissions"}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          <span>{isAr ? "إضافة موظف" : "Add Staff Member"}</span>
        </button>
      </div>

      <DataGrid<StaffUser>
        data={users}
        bulkDelete={{
          canDelete: (user) => currentUserId > 0 && user.id !== currentUserId,
          remove: async (user) => (await fetch(`/api/users/${user.id}`, { method: "DELETE" })).ok,
          refresh: fetchUsers,
        }}
        rowKey={(u) => u.id}
        loading={loading}
        loadingMessage={isAr ? "جاري التحميل..." : "Loading staff..."}
        emptyMessage={isAr ? "لا يوجد مستخدمون" : "No users found"}
        searchable={true}
        searchPlaceholder={isAr ? "بحث بالاسم أو اسم المستخدم أو البريد..." : "Search by name, username, or email..."}
        defaultPageSize={15}
        columns={[
          {
            key: "name",
            header: isAr ? "الاسم" : "Name",
            headerLabel: isAr ? "الاسم" : "Name",
            minWidth: 180,
            flex: 1.3,
            accessor: (u) => u.name || "",
            render: (u) => {
              const isSelf = u.id === currentUserId;
              return (
                <div className="font-semibold text-[var(--shell-text)] flex items-center gap-2">
                  <span className="truncate">{u.name}</span>
                  {isSelf && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 light:text-indigo-700 border border-indigo-500/25 font-semibold shrink-0">
                      {isAr ? "أنت" : "You"}
                    </span>
                  )}
                </div>
              );
            },
          },
          {
            key: "email",
            header: t("loginLabel"),
            headerLabel: t("loginLabel"),
            minWidth: 200,
            flex: 1.5,
            accessor: (u) => u.email || "",
            render: (u) => (
              <span className="text-[var(--shell-text-secondary)] truncate block">
                {u.email}
              </span>
            ),
          },
          {
            key: "role",
            header: isAr ? "الصلاحية" : "Role",
            headerLabel: isAr ? "الصلاحية" : "Role",
            minWidth: 130,
            flex: 0.9,
            accessor: (u) => (Boolean(u.isAdmin) ? "Admin" : "Staff"),
            filterOptions: [
              { value: "all", label: isAr ? "الكل" : "All" },
              { value: "admin", label: isAr ? "مدير" : "Admin" },
              { value: "staff", label: isAr ? "موظف" : "Staff" },
            ],
            defaultFilterOption: "all",
            filterFn: (u, filterText, optVal) => {
              const admin = Boolean(u.isAdmin);
              if (optVal === "admin" && !admin) return false;
              if (optVal === "staff" && admin) return false;
              if (filterText) {
                const label = admin ? "admin مدير" : "staff موظف";
                if (!label.includes(filterText.toLowerCase())) return false;
              }
              return true;
            },
            render: (u) => {
              const admin = Boolean(u.isAdmin);
              const isSelf = u.id === currentUserId;
              return (
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => handleToggleAdmin(u)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    admin
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      : "bg-slate-700/50 text-slate-300 border border-white/10"
                  } ${isSelf ? "opacity-60 cursor-not-allowed" : "hover:opacity-80"}`}
                >
                  <Shield className="h-3 w-3" />
                  <span>
                    {admin ? (isAr ? "مدير" : "Admin") : isAr ? "موظف" : "Staff"}
                  </span>
                </button>
              );
            },
          },
          {
            key: "actions",
            header: isAr ? "الإجراءات" : "Actions",
            headerLabel: isAr ? "الإجراءات" : "Actions",
            width: "108px",
            minWidth: 108,
            align: "end",
            sortable: false,
            filterable: false,
            hideable: false,
            render: (u) => {
              const isSelf = u.id === currentUserId;
              return (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(u)}
                    className="p-2 rounded-lg hover:bg-[var(--shell-hover)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] transition-colors"
                    title={isAr ? "تعديل" : "Edit"}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(u)}
                      className="p-2 rounded-lg hover:bg-red-500/15 text-red-400 transition-colors"
                      title={isAr ? "حذف" : "Delete"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="app-shell-popover w-full max-w-md rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  {editingUser
                    ? isAr
                      ? "تعديل بيانات الموظف"
                      : "Edit Staff Member"
                    : isAr
                      ? "إضافة موظف جديد"
                      : "Add Staff Member"}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="app-shell-btn p-1.5 rounded-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--shell-text-secondary)]">
                    {isAr ? "الاسم" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3.5 py-2 text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--shell-text-secondary)]">
                    {t("loginLabel")}
                  </label>
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3.5 py-2 text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--shell-text-secondary)]">
                    {editingUser
                      ? isAr
                        ? "كلمة المرور (اتركها فارغة للإبقاء عليها)"
                        : "Password (leave blank to keep current)"
                      : isAr
                        ? "كلمة المرور"
                        : "Password"}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3.5 py-2 text-sm"
                    required={!editingUser}
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isAdmin}
                    onChange={(e) => setIsAdmin(e.target.checked)}
                    className="w-4 h-4 rounded accent-slate-500"
                  />
                  <span className="text-sm">
                    {isAr ? "منح صلاحيات مدير النظام" : "Grant Administrator Privileges"}
                  </span>
                </label>

                {error && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-sm border border-white/10 hover:bg-white/5"
                  >
                    {isAr ? "إلغاء" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    <span>{saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ" : "Save"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      {deleteTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setDeleteTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="app-shell-popover w-full max-w-sm rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="text-base font-semibold">
                  {isAr ? "تأكيد الحذف" : "Confirm Delete"}
                </h3>
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)]">
                {isAr
                  ? `هل أنت متأكد من حذف حساب "${deleteTarget.name}"؟`
                  : `Are you sure you want to delete "${deleteTarget.name}"?`}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl text-sm border border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white"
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
