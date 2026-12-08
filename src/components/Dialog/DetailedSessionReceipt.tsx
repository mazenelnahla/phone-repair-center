import { AppLogo } from "../../config/appConfig";
import React, { useEffect, useState } from "react";
import Button from "../ui/Button";
import Dialog, { DialogHeader, DialogTitle, DialogDescription } from "../ui/Dialog";
import { Smartphone, Package, X, Check, UserCheck, Printer } from "lucide-react";
import { DataRecord, fetchSessionOrders, SessionOrder } from "../../DataHandle/storage";
import AddSnackDialog from "./AddSnackDialog";
import { formatPayment } from "../../lib/payment";
import { useLanguage } from "../../context/LanguageContext";

interface DetailedSessionReceiptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: DataRecord | null;
  onCheckout?: (id: number, labor: number, repairService: string, repairComment: string) => Promise<void>;
  onSaveDraft?: (id: number, labor: number, repairService: string, repairComment: string) => Promise<void>;
  onSaveComment?: (id: number, comment: string) => Promise<void>;
  onSaveService?: (id: number, service: string) => Promise<void>;
}

export default function DetailedSessionReceipt({
  open,
  onOpenChange,
  session,
  onCheckout,
  onSaveDraft,
  onSaveComment,
  onSaveService,
}: DetailedSessionReceiptProps) {
  const { language, isRtl, t } = useLanguage();
  const isAr = language === "ar";
  const [orders, setOrders] = useState<SessionOrder[]>([]);
  const [laborInput, setLaborInput] = useState("");
  const [repairService, setRepairService] = useState("");
  const [editingService, setEditingService] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [editingComment, setEditingComment] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [snackDialogOpen, setSnackDialogOpen] = useState(false);
  const storedPrice = Number(session?.hourlyRate) || 0;
  const suggestedLabor = Math.max(0, Math.round(storedPrice));
  const repairComment = session?.notes?.trim() || session?.Notes?.trim() || "";
  const savedService = session?.gameType?.trim() || session?.ModelName?.trim() || "";

  const loadOrders = async () => {
    if (!session) return;
    setOrdersLoaded(false);
    try {
      const list = await fetchSessionOrders(session.id);
      setOrders(list);
      setOrdersLoaded(true);
    } catch (err) {
      console.error("Failed to load repair parts:", err);
      setSaveError(isAr ? "تعذر تحميل قطع الغيار." : "Could not load repair parts.");
    }
  };

  useEffect(() => {
    if (open && session) {
      setLaborInput(String(suggestedLabor));
      setRepairService(savedService);
      setEditingService(false);
      setCommentDraft(repairComment);
      setEditingComment(false);
      setSaveError("");
      loadOrders();
    }
  }, [open, session, suggestedLabor, repairComment, savedService]);

  if (!open || !session) return null;

  const closed = Boolean(session.endTime);
  const startTime = new Date(session.startTime);
  const partsTotal = orders.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const labor = closed ? storedPrice - partsTotal : Number(laborInput || suggestedLabor);
  const grandTotal = closed ? storedPrice : labor + partsTotal;
  const paidAmount = session.paidPiastres == null
    ? t("paymentNotRecorded")
    : formatPayment(session.paidPiastres, language);
  const employee = session.staffMember || session.DoneBy;
  const canCheckout = Boolean(onCheckout) && !closed;
  const validLabor = Number.isSafeInteger(labor) && labor >= 0;
  const remainingPiastres = ordersLoaded && validLabor && Number.isFinite(grandTotal)
    ? Math.max(0, Math.round(Number(grandTotal.toFixed(2)) * 100) - (session.paidPiastres ?? 0))
    : null;
  const canEditComment = closed && Boolean(onSaveComment);
  const commentLabel = isAr ? "ملاحظات الإصلاح" : "Repair Comment";

  async function handleConfirmCheckout() {
    if (!session || !onCheckout || saving || !ordersLoaded) return;
    if (!validLabor) {
      setSaveError(isAr ? "أدخل أجرة الإصلاح بالجنيهات الصحيحة." : "Enter the labor charge in whole EGP.");
      return;
    }
    const service = repairService.trim();
    if (!service) {
      setSaveError(isAr ? "أدخل خدمة الإصلاح التي تم تنفيذها." : "Enter the repair service performed.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await onCheckout(session.id, labor, service, commentDraft.trim());
    } catch {
      setSaveError(isAr ? "تعذر إتمام التسليم." : "Could not complete pickup.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveComment() {
    if (!session || !onSaveComment || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      await onSaveComment(session.id, commentDraft.trim());
      setEditingComment(false);
    } catch {
      setSaveError(isAr ? "تعذر حفظ ملاحظات الإصلاح." : "Could not save the repair comment.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDraft() {
    if (!session || !onSaveDraft || saving) return;
    if (!validLabor) {
      setSaveError(isAr ? "أدخل أجرة الإصلاح بالجنيهات الصحيحة." : "Enter the labor charge in whole EGP.");
      return;
    }
    setDraftSaved(false);
    setSaving(true);
    setSaveError("");
    try {
      await onSaveDraft(session.id, labor, repairService.trim(), commentDraft.trim());
      setDraftSaved(true);
    } catch {
      setSaveError(isAr ? "تعذر حفظ مسودة الإصلاح." : "Could not save the repair draft.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveService() {
    const service = repairService.trim();
    if (!session || !onSaveService || !service || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      await onSaveService(session.id, service);
      setEditingService(false);
    } catch {
      setSaveError(isAr ? "تعذر حفظ خدمة الإصلاح." : "Could not save the repair service.");
    } finally {
      setSaving(false);
    }
  }

  const handlePrint = () => {
    window.print();
  };

  const currencyLabel = isAr ? "ج.م" : "EGP";
  const now = new Date();
  const printDateStr = now.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const printTimeStr = now.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div id="print-area" dir={isRtl ? "rtl" : "ltr"} className="bg-slate-900 light:bg-white border border-slate-500/30 light:border-slate-300 rounded-2xl shadow-2xl w-[96vw] max-w-xl max-h-[92vh] overflow-y-auto p-4 md:p-6 text-slate-100 light:text-slate-900 print:bg-white print:text-black print:border-0 print:shadow-none print:w-full print:max-w-none print:p-0">
            
            {/* Top Logo & Date/Time Header - PRINT ONLY (Hidden on screen dialog view) */}
            <div className="hidden print:block text-center border-b border-dashed border-slate-300 pb-3 mb-4">
              <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-black mb-1.5 print:flex print:items-center print:justify-center">
                <AppLogo className="h-10 w-10 grid place-items-center" iconClassName="w-7 h-7 text-black" />
              </div>
              <h2 className="text-xl font-black tracking-tight text-black">
                {t("appName")}
              </h2>
              <p className="text-xs text-slate-700 font-semibold mt-0.5">
                {t("appSub")}
              </p>
              <div className="mt-2 flex items-center justify-center gap-3 text-xs text-slate-800 font-medium print:flex print:items-center print:justify-center">
                <span> {printDateStr}</span>
                <span>•</span>
                <span>⏰ {printTimeStr}</span>
              </div>
            </div>

            <DialogHeader>
              <div className="flex items-center justify-between border-b border-white/10 light:border-slate-200 pb-3 mb-4 no-print">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-slate-500/20 light:bg-slate-100 border border-slate-500/30 text-slate-400 light:text-slate-700">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
                      {isAr ? "فاتورة الإصلاح والتسليم" : "Repair Receipt & Pickup"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-400 light:text-slate-600">
                      {isAr ? "الجهاز: " : "Device: "}<strong className="text-slate-400 light:text-slate-700">{session.Device_Type} - {session.VendorName}</strong>
                    </DialogDescription>
                  </div>
                </div>
                <button
                  onClick={() => onOpenChange(false)}
                  className="p-2 rounded-lg text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              {/* Customer & Staff Info */}
              <div className="grid grid-cols-2 gap-3 bg-slate-800/60 light:bg-slate-100 p-3 rounded-xl border border-white/5 light:border-slate-200 text-xs print:bg-slate-50 print:border-slate-300 print:text-black">
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "اسم العميل:" : "Customer Name:"}</span>
                  <strong className="text-white light:text-slate-900 print:text-black text-sm">{session.CustomerName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "رقم الهاتف:" : "Phone Number:"}</span>
                  <strong className="text-slate-300 light:text-slate-800 print:text-black">{session.CustomerPhoneNumber || (isAr ? "غير متوفر" : "N/A")}</strong>
                </div>
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "وقت الاستلام:" : "Received:"}</span>
                  <strong className="text-slate-300 light:text-slate-800 print:text-black">{startTime.toLocaleString(isAr ? 'ar-EG' : [], { hour: '2-digit', minute: '2-digit' })}</strong>
                </div>
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "الموظف المستلم:" : "Received by:"}</span>
                  <strong className="text-blue-400 light:text-blue-700 print:text-black flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 no-print" />
                    {employee}
                  </strong>
                </div>
              </div>

              <div className="rounded-xl border app-shell-divider p-3 text-sm print:text-black">
                <strong>#{session.id} · {session.stationType} {session.stationName}</strong>
                {(session.sessionNotes || session.issue) && (
                  <p className="mt-2 whitespace-pre-wrap break-words"><strong>{t("colIssue")}</strong> · {session.sessionNotes || session.issue}</p>
                )}
                {(canCheckout || editingService) && (
                  <div className="no-print mt-3 border-t app-shell-divider pt-2">
                    <label htmlFor="completed-repair-service" className="block font-semibold">{t("colModel")}</label>
                    <textarea
                      id="completed-repair-service"
                      rows={2}
                      required
                      disabled={saving}
                      value={repairService}
                      onChange={(event) => {
                        setRepairService(event.target.value);
                        setDraftSaved(false);
                      }}
                      placeholder={isAr ? "مثال: تم استبدال الشاشة" : "e.g. Replaced the screen"}
                      className="mt-1 w-full rounded-lg border app-shell-divider bg-[var(--shell-workspace)] p-2"
                    />
                    {editingService && (
                      <div className="flex gap-2">
                        <Button type="button" size="sm" disabled={saving || !repairService.trim()} onClick={handleSaveService}>{t("save")}</Button>
                        <Button type="button" size="sm" disabled={saving} onClick={() => setEditingService(false)}>{t("cancel")}</Button>
                      </div>
                    )}
                  </div>
                )}
                {!canCheckout && !editingService && (
                  <section className="mt-3 border-t app-shell-divider pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold">{t("colModel")}</h3>
                      {closed && onSaveService && !savedService && (
                        <button
                          type="button"
                          className="no-print text-xs font-semibold underline"
                          onClick={() => {
                            setRepairService("");
                            setEditingService(true);
                            setSaveError("");
                          }}
                        >
                          {isAr ? "إضافة خدمة الإصلاح" : "Add Repair Service"}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words">
                      {savedService || (isAr ? "لا توجد خدمة إصلاح مسجلة." : "No repair service recorded.")}
                    </p>
                  </section>
                )}
                {canCheckout && repairService.trim() && (
                  <p className="hidden whitespace-pre-wrap break-words print:block"><strong>{t("colModel")}</strong> · {repairService.trim()}</p>
                )}
                {(canCheckout || (canEditComment && editingComment)) && (
                  <div className="no-print mt-3 border-t app-shell-divider pt-2">
                    <label htmlFor="receipt-repair-comment" className="block font-semibold">{commentLabel}</label>
                    <textarea
                      id="receipt-repair-comment"
                      rows={2}
                      value={commentDraft}
                      disabled={saving}
                      onChange={(event) => {
                        setCommentDraft(event.target.value);
                        setDraftSaved(false);
                      }}
                      className="mt-1 w-full rounded-lg border app-shell-divider bg-[var(--shell-workspace)] p-2"
                    />
                    {editingComment && (
                      <div className="flex gap-2">
                        <Button type="button" size="sm" disabled={saving} onClick={handleSaveComment}>{t("save")}</Button>
                        <Button type="button" size="sm" disabled={saving} onClick={() => setEditingComment(false)}>{t("cancel")}</Button>
                      </div>
                    )}
                  </div>
                )}
                {!canCheckout && !editingComment && (
                  <div className="no-print mt-3 border-t app-shell-divider pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold">{commentLabel}</h3>
                      {canEditComment && (
                        <button
                          type="button"
                          className="text-xs font-semibold underline"
                          onClick={() => {
                            setCommentDraft(repairComment);
                            setEditingComment(true);
                            setSaveError("");
                          }}
                        >
                          {repairComment ? (isAr ? "تعديل الملاحظة" : "Edit Comment") : (isAr ? "إضافة ملاحظة" : "Add Comment")}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words">
                      {repairComment || (isAr ? "لا توجد ملاحظة محفوظة." : "No repair comment saved.")}
                    </p>
                  </div>
                )}
                {(canCheckout ? commentDraft.trim() : repairComment) && (
                  <div className="hidden print:block">
                    <h3 className="font-semibold">{commentLabel}</h3>
                    <p className="whitespace-pre-wrap break-words">{canCheckout ? commentDraft.trim() : repairComment}</p>
                  </div>
                )}
              </div>

              {/* Parts breakdown */}
              <div className="bg-slate-800/80 light:bg-slate-100 p-4 rounded-xl border border-white/10 light:border-slate-200 space-y-3 print:bg-slate-50 print:border-slate-300 print:text-black">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-400 light:text-amber-700 print:text-black flex items-center gap-1.5 uppercase tracking-wider">
                    <Package className="w-4 h-4 no-print" />
                    {isAr ? "قطع الغيار المستخدمة" : "Parts Used"}
                  </h4>
                  {canCheckout && <button
                    type="button"
                    onClick={() => setSnackDialogOpen(true)}
                    className="text-xs font-semibold text-amber-300 light:text-amber-800 hover:text-amber-200 bg-amber-500/20 light:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-500/30 light:border-amber-300 flex items-center gap-1 no-print"
                  >
                    {isAr ? "+ إضافة / تعديل الطلبات" : "+ Edit Parts"}
                  </button>}
                </div>

                {orders.length === 0 ? (
                  <p className="text-xs text-slate-500 light:text-slate-500 italic text-center py-2">{isAr ? "لم تتم إضافة قطع غيار لهذه الفاتورة." : "No parts added to this ticket."}</p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                    {orders.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs text-slate-300 light:text-slate-800 print:text-black bg-slate-900/60 light:bg-white p-2 rounded border border-white/5 light:border-slate-200">
                        <span>{item.quantity}x {item.itemName}</span>
                        <strong className="text-amber-300 light:text-amber-700 print:text-black">{item.price * item.quantity} {currencyLabel}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Financial Grand Total */}
              <div className="bg-slate-950/80 light:bg-slate-50 p-4 rounded-xl border border-slate-500/40 light:border-slate-300 text-slate-300 light:text-slate-950 space-y-2">
                <div className="flex justify-between text-xs text-slate-300 light:text-slate-700">
                  <span>{isAr ? "أجرة الإصلاح:" : "Labor:"}</span>
                  {canCheckout ? (
                    <input
                      aria-label={isAr ? "أجرة الإصلاح" : "Labor charge"}
                      type="number"
                      min="0"
                      step="1"
                      disabled={saving}
                      value={laborInput}
                      placeholder={String(suggestedLabor)}
                      onChange={(event) => {
                        setLaborInput(event.target.value);
                        setDraftSaved(false);
                      }}
                      className="w-24 rounded-md border app-shell-divider bg-[var(--shell-workspace)] px-2 py-1 text-end"
                    />
                  ) : <strong>{ordersLoaded ? Number(labor.toFixed(2)) : "…"} {currencyLabel}</strong>}
                </div>
                <div className="flex justify-between text-xs text-amber-300 light:text-amber-800">
                  <span>{isAr ? "إجمالي قطع الغيار:" : "Parts Total:"}</span>
                  <span className="font-semibold text-amber-400 light:text-amber-800">+{partsTotal.toFixed(2)} {currencyLabel}</span>
                </div>
                <div className="border-t border-slate-500/30 light:border-slate-300 pt-2 flex justify-between items-center text-lg font-extrabold text-white light:text-slate-900">
                  <span className="text-white light:text-slate-900">{isAr ? "إجمالي الفاتورة النهائية:" : "Grand Total Bill:"}</span>
                  <span className="text-2xl text-slate-400 light:text-slate-700 font-black">{ordersLoaded || closed ? grandTotal.toFixed(2) : "…"} {currencyLabel}</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 text-sm font-semibold text-slate-200 light:text-slate-900 print:text-black">
                  <span>{t("amountPaid")}</span>
                  <bdi className="tabular-nums">{paidAmount}</bdi>
                </div>
                {canCheckout && (
                  <div className="flex items-baseline justify-between gap-3 border-t app-shell-divider pt-2 text-base font-bold text-[var(--shell-active-text)] print:text-black">
                    <span>{t("remainingBalance")}</span>
                    <bdi className="tabular-nums" aria-live="polite">
                      {remainingPiastres === null ? "—" : formatPayment(remainingPiastres, language)}
                    </bdi>
                  </div>
                )}
              </div>

              {saveError && <p role="alert" className="text-sm text-red-400">{saveError}</p>}
              {draftSaved && <p role="status" className="no-print text-sm">{isAr ? "تم حفظ المسودة. طلب الإصلاح ما زال مفتوحًا." : "Draft saved. The repair ticket is still open."}</p>}
              {/* Receipt Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 no-print">
                <Button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="h-10 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button
                  type="button"
                  disabled={!ordersLoaded}
                  onClick={handlePrint}
                  className="h-10 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  {isAr ? "طباعة الفاتورة" : "Print Receipt"}
                </Button>
                {canCheckout && onSaveDraft && (
                  <Button type="button" disabled={saving} onClick={handleSaveDraft} className="h-10 text-xs">
                    {isAr ? "حفظ المسودة" : "Save Draft"}
                  </Button>
                )}
                {canCheckout && <Button
                  type="button"
                  disabled={!ordersLoaded || saving}
                  onClick={handleConfirmCheckout}
                  className="flex-1 h-10 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-slate-600/30"
                >
                  <Check className="w-4 h-4" />
                  {isAr ? "تأكيد التسليم" : "Confirm Pickup"}
                </Button>}
              </div>
            </div>
          </div>
        </div>
      </Dialog>

      <AddSnackDialog
        open={snackDialogOpen}
        onOpenChange={setSnackDialogOpen}
        session={session}
        onOrdersUpdated={loadOrders}
      />
    </>
  );
}

