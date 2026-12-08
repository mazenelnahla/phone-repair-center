import { FormEvent, useEffect, useState } from "react";
import { PlusCircle, X } from "lucide-react";
import { createRecord } from "../../DataHandle/storage";
import { loadStations, Station } from "../../DataHandle/Station";
import { loadPhoneBrands } from "../../DataHandle/phoneBrands";
import { parsePayment } from "../../lib/payment";
import { useLanguage } from "../../context/LanguageContext";
import Dialog, { DialogDescription, DialogHeader, DialogTitle } from "../ui/Dialog";
import Field from "../ui/Field";
import Label from "../ui/Label";

const paymentDigits = /^[0-9٠-٩۰-۹]*$/;

interface NewSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function NewSessionDialog({ open, onOpenChange, onSuccess }: NewSessionDialogProps) {
  const { t, language } = useLanguage();
  const isAr = language === "ar";
  const [brand, setBrand] = useState("Apple");
  const [phoneBrands, setPhoneBrands] = useState<string[]>([]);
  const [brandLoadFailed, setBrandLoadFailed] = useState(false);
  const [models, setModels] = useState<Station[]>([]);
  const [receivedAmount, setReceivedAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setBrand("Apple");
    setReceivedAmount("");
    setPhoneBrands([]);
    setBrandLoadFailed(false);
    loadPhoneBrands().then((brands) => {
      if (active) {
        setPhoneBrands(brands);
        setBrand(brands[0] ?? "");
      }
    }).catch(() => {
      if (active) setBrandLoadFailed(true);
    });
    setError("");
    loadStations().then((stations) => {
      if (active) setModels(stations);
    }).catch(() => {
      if (active) setModels([]);
    });
    return () => { active = false; };
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phoneBrands.includes(brand)) return;
    const form = new FormData(event.currentTarget);
    const text = (field: string) => String(form.get(field) ?? "").trim();
    if (!text("customer") || !text("model") || !text("issue")) {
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
        stationType: brand,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
        <div className="app-shell-popover rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shell-scroll p-6">
          <DialogHeader>
            <div className="flex items-start justify-between border-b app-shell-divider pb-4 mb-4">
              <div>
                <DialogTitle>{t("addJob")}</DialogTitle>
                <DialogDescription>{t("deviceCheckInDesc")}</DialogDescription>
              </div>
              <button type="button" aria-label={t("cancel")} onClick={() => onOpenChange(false)} className="rounded-lg p-2 hover:bg-[var(--shell-hover)]">
                <X size={18} />
              </button>
            </div>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {brandLoadFailed && <p role="alert" className="text-sm text-red-400">{isAr ? "تعذر تحميل مورّدي الهواتف. أغلق النموذج وافتحه مجدداً." : "Could not load phone vendors. Close and reopen the form to retry."}</p>}
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="customer" name="customer" label={t("colCustomerName")} required />
              <Field
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                dir="ltr"
                label={t("colCustomerPhone")}
                placeholder="01012345678"
                maxLength={11}
                pattern="01[0-9]{9}"
                title={isAr ? "أدخل 11 رقمًا تبدأ بـ 01" : "Enter 11 digits starting with 01"}
              />
              <div className="grid gap-1">
                <Label htmlFor="brand">{t("colDeviceType")}</Label>
                <select id="brand" disabled={!phoneBrands.length} value={brand} onChange={(event) => setBrand(event.target.value)} className="h-10 rounded-xl border app-shell-divider bg-[var(--shell-workspace)] px-3 text-sm">
                  {phoneBrands.map((name) => <option key={name}>{name}</option>)}
                </select>
              </div>
              <Field id="model" name="model" label={t("colVendor")} list="phone-models" required />
              <datalist id="phone-models">
                {models.filter((model) => model.stationType === brand).map((model) => <option key={model.id} value={model.name} />)}
              </datalist>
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
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border app-shell-divider p-4">
              <Field id="issue" name="issue" label={t("colIssue")} required />
              <Field id="notes" name="notes" label={t("colNotes")} />
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t app-shell-divider">
              <button type="button" onClick={() => onOpenChange(false)} className="h-10 px-4 rounded-xl border app-shell-divider text-xs font-semibold">{t("cancel")}</button>
              <button type="submit" disabled={submitting || !phoneBrands.length} className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50">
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
