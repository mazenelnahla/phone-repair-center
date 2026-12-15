import { customerPhoneProps } from "../../lib/customerPhone";
import { FormEvent, useEffect, useState } from "react";
import { PlusCircle, X } from "lucide-react";
import { createRecord } from "../../DataHandle/storage";
import { loadStations, Station } from "../../DataHandle/Station";
import { loadDeviceBrands } from "../../DataHandle/deviceBrands";
import { parsePayment } from "../../lib/payment";
import { useLanguage } from "../../context/LanguageContext";
import Dialog, { DialogHeader, DialogTitle } from "../ui/Dialog";
import Field from "../ui/Field";

const paymentDigits = /^[0-9٠-٩۰-۹]*$/;

interface NewSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function NewSessionDialog({ open, onOpenChange, onSuccess }: NewSessionDialogProps) {
  const { t, language } = useLanguage();
  const isAr = language === "ar";
  const [phone, setPhone] = useState("");
  const [brand, setBrand] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [models, setModels] = useState<Station[]>([]);
  const [receivedAmount, setReceivedAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setPhone("");
    setBrand("");
    setReceivedAmount("");
    setBrands([]);
    setModels([]);
    loadDeviceBrands().catch(() => []).then((suggestions) => {
      if (active) setBrands(suggestions);
    });
    setError("");
    loadStations().then((stations) => {
      if (active) setModels(stations);
    });
    return () => { active = false; };
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (field: string) => String(form.get(field) ?? "").trim();
    if (!text("customer") || !brand.trim() || !text("model") || !text("issue")) {
      setError(isAr ? "أكمل الحقول المطلوبة." : "Complete the required fields.");
      return;
    }

    const received = text("received");
    const paidPiastres = received ? parsePayment(received) : null;
    if (!paymentDigits.test(received) || (received && paidPiastres === null)) {
      setError(t("invalidWholePaymentAmount"));
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await createRecord({
        startTime: new Date().toISOString(),
        endTime: "",
        customerName: text("customer"),
        customerPhone: text("phone"),
        stationType: brand.trim(),
        stationName: text("model"),
        gameType: "",
        sessionNotes: text("issue"),
        hourlyRate: "0",
        paidPiastres,
        staffMember: localStorage.getItem("username") || "Staff",
        notes: text("notes"),
      });
      onOpenChange(false);
      onSuccess?.();
    } catch {
      setError(isAr ? "تعذر حفظ طلب الإصلاح." : "Could not save the repair ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  const matchingModels = models.filter(
    (model) => (model.stationType ?? "").toLowerCase() === brand.trim().toLowerCase()
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
        <div className="app-shell-popover rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shell-scroll p-4 sm:p-6">
          <DialogHeader>
            <div className="flex items-start justify-between border-b app-shell-divider pb-4 mb-4">
              <DialogTitle>{t("addJob")}</DialogTitle>
              <button type="button" aria-label={t("cancel")} onClick={() => onOpenChange(false)} className="rounded-lg p-2 hover:bg-[var(--shell-hover)]">
                <X size={18} />
              </button>
            </div>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="customer" name="customer" label={t("colCustomerName")} required />
              <Field
                id="phone"
                name="phone"
                label={t("colCustomerPhone")}
                placeholder="01012345678"
                {...customerPhoneProps(isAr, phone, setPhone)}
              />
              <Field
                id="brand"
                label={isAr ? "العلامة التجارية" : "Brand Name"}
                required
                list="repair-brands"
                maxLength={80}
                value={brand}
                onChange={(event) => setBrand(event.target.value)}
              />
              <datalist id="repair-brands">
                {brands.map((name) => <option key={name} value={name} />)}
              </datalist>
              <Field id="model" label={isAr ? "اسم الجهاز / الموديل" : "Device Name / Model"} list="repair-models" required />
              <datalist id="repair-models">
                {matchingModels.map((model) => <option key={model.id} value={model.name} />)}
              </datalist>
              <div className="sm:col-span-2">
                <Field id="issue" name="issue" label={t("colIssue")} required />
              </div>
            </div>
            <details className="text-sm">
              <summary className="cursor-pointer py-1 font-medium text-[var(--shell-text-secondary)]">
                {isAr ? "تفاصيل إضافية (اختياري)" : "More details (optional)"}
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="received"
                  name="received"
                  label={t("receivedFromCustomer")}
                  inputMode="numeric"
                  dir="ltr"
                  value={receivedAmount}
                  onChange={(event) => {
                    const amount = event.target.value;
                    if (paymentDigits.test(amount)) setReceivedAmount(amount);
                  }}
                />
                <Field id="notes" name="notes" label={t("colNotes")} />
              </div>
            </details>
            <div className="flex justify-end gap-2 pt-4 border-t app-shell-divider">
              <button type="button" onClick={() => onOpenChange(false)} className="h-10 px-4 rounded-xl border app-shell-divider text-xs font-semibold">{t("cancel")}</button>
              <button type="submit" disabled={submitting} className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50">
                <PlusCircle size={16} />
                {t("save")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Dialog>
  );
}
