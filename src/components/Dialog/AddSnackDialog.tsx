import React, { useState, useEffect } from "react";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Label from "../ui/Label";
import Dialog, { DialogHeader, DialogTitle, DialogDescription } from "../ui/Dialog";
import { Package, Plus, Minus, Trash2, X, ShoppingBag, Search } from "lucide-react";
import {
  fetchMenuItems,
  createMenuItem,
  deleteMenuItem,
  fetchSessionOrders,
  addSessionOrder,
  updateSessionOrderQuantity,
  MenuItem,
  SessionOrder,
  DataRecord,
} from "../../DataHandle/storage";
import { formatWholeNumber } from "../../lib/payment";

interface AddSnackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: DataRecord | null;
  onOrdersUpdated: () => void;
}

export default function AddSnackDialog({
  open,
  onOpenChange,
  session,
  onOrdersUpdated,
}: AddSnackDialogProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<SessionOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");

  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Part");
  const [newItemStock, setNewItemStock] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [showAddMenu, setShowAddMenu] = useState(false);

  const loadData = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [menu, rawOrders] = await Promise.all([
        fetchMenuItems(),
        fetchSessionOrders(session.id),
      ]);
      setMenuItems(menu);

      setOrders(rawOrders);
    } catch (err) {
      console.error("Failed to load parts data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && session) {
      loadData();
    }
  }, [open, session]);

  useEffect(() => {
    if (!open) {
      setCatalogSearch("");
      setError("");
    }
  }, [open]);

  const saveParts = async (save: () => Promise<unknown>) => {
    setSaving(true);
    setError("");
    try {
      await save();
      await loadData();
      onOrdersUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save parts.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleAddOrder = (item: MenuItem) => {
    if (!session) return;
    void saveParts(() => addSessionOrder({ recordId: session.id, menuItemId: item.id, quantity: 1 }));
  };

  const handleUpdateOrderQuantity = (order: SessionOrder, quantity: number) => {
    void saveParts(() => updateSessionOrderQuantity(order.id, quantity, order.quantity));
  };

  const handleCreateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemPrice) return;
    await saveParts(async () => {
      await createMenuItem({
        name: newItemName,
        category: newItemCategory,
        price: Number(newItemPrice),
        stock: Number(newItemStock),
      });
      setNewItemName("");
      setNewItemPrice("");
      setNewItemStock("");
      setShowAddMenu(false);
    });
  };

  const handleDeleteMenuItem = (id: number) => {
    void saveParts(async () => {
      if (!(await deleteMenuItem(id))) throw new Error("Could not remove this part from the catalog.");
    });
  };

  const isAdmin = localStorage.getItem("isAdmin") === "true";

  const ordersTotal = orders.reduce((acc, o) => acc + o.price * o.quantity, 0);
  const search = catalogSearch.trim().toLowerCase();
  const matchingParts = menuItems.filter((item) =>
    item.name.toLowerCase().includes(search) ||
    item.category?.toLowerCase().includes(search)
  );

  if (!open || !session) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} ariaLabel="Add Parts" className="sm:max-w-4xl p-4 sm:p-6">
      <div className="min-w-0">
          <DialogHeader>
            <div className="flex items-start justify-between gap-3 border-b border-white/10 light:border-slate-200 pb-4">
              <div className="flex min-w-0 items-start gap-3">
                <div className="shrink-0 p-2.5 rounded-xl bg-amber-500/20 light:bg-amber-100 border border-amber-500/30 text-amber-400 light:text-amber-700">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-bold text-white light:text-slate-900">
                    Parts & Accessories
                  </DialogTitle>
                  <DialogDescription className="flex flex-wrap gap-x-4 gap-y-1 break-words">
                    <span>Device <strong>{[session.Device_Type, session.VendorName].filter(Boolean).join(" ")}</strong></span>
                    <span>Customer <strong>{session.CustomerName}</strong></span>
                  </DialogDescription>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Add Parts"
                onClick={() => onOpenChange(false)}
                className="shrink-0 p-2 rounded-lg text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </DialogHeader>

          {error && <p role="alert" className="mb-2 text-sm text-red-400 light:text-red-700">{error}</p>}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="min-w-0 bg-slate-800/60 light:bg-slate-100 p-3 sm:p-4 rounded-xl border border-white/10 light:border-slate-200">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="text-sm font-bold text-slate-200 light:text-slate-900 flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-400 light:text-amber-600" />
                    Parts Catalog
                  </h4>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowAddMenu(!showAddMenu)}
                      className="text-xs text-blue-400 light:text-blue-700 hover:text-blue-300 font-semibold flex items-center gap-1 bg-blue-500/10 light:bg-blue-100 px-2 py-1 rounded-lg border border-blue-500/20 light:border-blue-300"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {showAddMenu ? "Cancel" : "New Part"}
                    </button>
                  )}
                </div>

                {isAdmin && showAddMenu && (
                  <form onSubmit={handleCreateMenuItem} className="space-y-3 bg-slate-900/90 light:bg-white p-3 rounded-lg border border-blue-500/40 light:border-blue-300 mb-3 shadow-md">
                    <div>
                      <Label htmlFor="new-part-name" className="mb-1 block text-xs font-semibold">Part name</Label>
                      <Input
                        id="new-part-name"
                        placeholder="e.g. USB-C charging port"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        className="h-8 text-xs bg-slate-800 light:bg-slate-50 border-white/10 light:border-slate-300 text-white light:text-slate-900"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="new-part-category" className="mb-1 block text-xs font-semibold">Category</Label>
                        <select
                          id="new-part-category"
                          value={newItemCategory}
                          onChange={(e) => setNewItemCategory(e.target.value)}
                          className="w-full h-8 text-xs bg-slate-800 light:bg-slate-50 border border-white/10 light:border-slate-300 rounded-md px-2 text-white light:text-slate-900 outline-none"
                        >
                          <option value="Part" className="bg-slate-900 light:bg-white text-white light:text-slate-900">Part</option>
                          <option value="Accessory" className="bg-slate-900 light:bg-white text-white light:text-slate-900">Accessory </option>
                          <option value="Other" className="bg-slate-900 light:bg-white text-white light:text-slate-900">Other </option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="new-part-price" className="mb-1 block text-xs font-semibold">Price (EGP)</Label>
                        <Input
                          type="number"
                          id="new-part-price"
                          min="0"
                          step="any"
                          placeholder="25"
                          value={newItemPrice}
                          onChange={(e) => setNewItemPrice(e.target.value)}
                          className="h-8 text-xs bg-slate-800 light:bg-slate-50 border-white/10 light:border-slate-300 font-bold text-amber-400 light:text-amber-700"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="new-part-stock" className="mb-1 block text-xs font-semibold">Starting stock</Label>
                      <Input
                        id="new-part-stock"
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={newItemStock}
                        onChange={(event) => setNewItemStock(event.target.value)}
                        className="h-8 text-xs bg-slate-800 light:bg-slate-50 border-white/10 light:border-slate-300"
                      />
                    </div>
                    <Button size="sm" type="submit" disabled={saving} className="w-full h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold">
                      Save to Catalog
                    </Button>
                  </form>
                )}

                <div className="relative mb-3">
                  <Search aria-hidden="true" className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 light:text-slate-600" />
                  <Input
                    type="search"
                    aria-label="Search parts catalog"
                    placeholder="Search parts…"
                    value={catalogSearch}
                    onChange={(event) => setCatalogSearch(event.target.value)}
                    className="h-8 ps-8 text-xs bg-slate-900 light:bg-white border-white/10 light:border-slate-300 text-white light:text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pe-1">
                  {matchingParts.length === 0 ? (
                    <p role="status" className="text-xs text-slate-500 light:text-slate-500 text-center py-6">
                      {loading ? "Loading parts…" : menuItems.length === 0 ? "No parts in the catalog yet." : "No parts match your search."}
                    </p>
                  ) : (
                    matchingParts.map((item) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-2.5 rounded-xl bg-slate-900/80 light:bg-white border border-white/5 light:border-slate-200 hover:border-amber-500/50 transition-all group"
                      >
                        <div className="min-w-0 break-words">
                          <div className="text-xs font-bold text-white light:text-slate-900">{item.name}</div>
                          <div className="flex flex-wrap gap-x-2 text-[11px] font-semibold tabular-nums text-amber-400 light:text-amber-700">
                            <span className="whitespace-nowrap">{formatWholeNumber(item.price)} EGP</span>
                            <span>{item.stock ? `${item.stock} in stock` : "Out of stock"}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Add ${item.name} to repair`}
                            onClick={() => handleAddOrder(item)}
                            disabled={loading || saving || item.stock === 0}
                            className="px-2 py-1.5 whitespace-nowrap rounded-lg bg-amber-500/20 light:bg-amber-100 hover:bg-amber-500 text-amber-300 light:text-amber-800 hover:text-black font-extrabold text-xs transition-colors disabled:opacity-50 flex items-center gap-1 border border-amber-500/30 light:border-amber-300"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              aria-label={`Remove ${item.name} from catalog`}
                              onClick={() => handleDeleteMenuItem(item.id)}
                              disabled={saving}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 light:hover:bg-slate-200 transition-colors"
                              title="Remove from catalog"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-4 bg-slate-800/50 light:bg-slate-100 p-3 sm:p-4 rounded-xl border border-white/10 light:border-slate-200 flex flex-col justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-200 light:text-slate-900 flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-slate-400 light:text-slate-600" />
                    Parts on This Ticket
                  </span>
                  <span className="text-xs font-semibold bg-slate-500/20 light:bg-slate-100 text-slate-300 light:text-slate-800 px-2 py-0.5 rounded-full border border-slate-500/30 light:border-slate-300">
                    {orders.length} {orders.length === 1 ? "part" : "parts"}
                  </span>
                </h4>

                <div className="space-y-2 max-h-56 overflow-y-auto pe-1">
                  {orders.length === 0 ? (
                    <p className="text-xs text-slate-500 light:text-slate-500 text-center py-8">No parts have been added to this ticket.</p>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 light:bg-white border border-white/5 light:border-slate-200 text-xs"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <div className="flex shrink-0 items-center gap-1 bg-slate-800 light:bg-slate-100 p-0.5 rounded-md border border-white/10 light:border-slate-300">
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderQuantity(order, order.quantity - 1)}
                              disabled={loading || saving}
                              className="w-5 h-5 rounded hover:bg-slate-700 light:hover:bg-slate-200 text-slate-300 light:text-slate-700 hover:text-white light:hover:text-slate-900 flex items-center justify-center transition-colors disabled:opacity-40"
                              title="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[20px] font-bold text-slate-400 light:text-slate-700 text-center text-xs px-0.5">
                              {order.quantity}x
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderQuantity(order, order.quantity + 1)}
                              disabled={loading || saving || !menuItems.some((item) => item.id === order.menuItemId && item.stock > 0)}
                              className="w-5 h-5 rounded hover:bg-slate-700 light:hover:bg-slate-200 text-slate-300 light:text-slate-700 hover:text-white light:hover:text-slate-900 flex items-center justify-center transition-colors disabled:opacity-40"
                              title="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="min-w-0 break-words font-medium text-slate-200 light:text-slate-900">{order.itemName}</span>
                        </div>
                        <div className="flex items-center gap-2 whitespace-nowrap tabular-nums">
                          <span className="font-bold text-slate-400 light:text-slate-700">{formatWholeNumber(order.price * order.quantity)} EGP</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderQuantity(order, 0)}
                            disabled={loading || saving}
                            className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
                            title="Remove from repair"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Total Summary */}
              <div className="border-t border-white/10 light:border-slate-200 pt-3 mt-3">
                <div className="flex items-center justify-between gap-2 text-sm font-bold tabular-nums">
                  <span className="text-slate-300 light:text-slate-700">Parts total</span>
                  <span className="text-amber-400 light:text-amber-700 text-base">{formatWholeNumber(ordersTotal)} EGP</span>
                </div>
                <Button
                  onClick={() => onOpenChange(false)}
                  className="w-full mt-3 h-9 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg"
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
      </div>
    </Dialog>
  );
}
