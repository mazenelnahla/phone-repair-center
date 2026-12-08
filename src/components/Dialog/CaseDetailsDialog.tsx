import React, { useState } from "react";
import { DataRecord } from "../../DataHandle/storage";
import { formatPayment, parsePayment } from "../../lib/payment";
import { useLanguage } from "../../context/LanguageContext";
import Dialog, { DialogDescription, DialogHeader, DialogTitle } from "../ui/Dialog";

interface CaseDetailsDialogProps {
  session: DataRecord;
  onClose: () => void;
  onSavePayment: (id: number, paidPiastres: number) => Promise<void>;
}

export default function CaseDetailsDialog({ session, onClose, onSavePayment }: CaseDetailsDialogProps) {
  const { t, language } = useLanguage();
  const paidPiastres = session.paidPiastres;
  const [paymentInput, setPaymentInput] = useState(
    paidPiastres == null ? "" : (paidPiastres / 100).toFixed(2)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<"invalidPaymentAmount" | "paymentSaveError" | null>(null);
  const paidAmount = paidPiastres == null
    ? t("paymentNotRecorded")
    : formatPayment(paidPiastres, language);

  async function savePayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const amount = parsePayment(paymentInput);
    if (amount === null) {
      setError("invalidPaymentAmount");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSavePayment(session.id, amount);
      setPaymentInput((amount / 100).toFixed(2));
    } catch {
      setError("paymentSaveError");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()} ariaLabel={`${t("caseDetails")} #${session.id}`}>
      <DialogHeader className="flex items-start justify-between gap-3">
        <div>
          <DialogTitle>{t("caseDetails")} #{session.id}</DialogTitle>
          <DialogDescription>{session.stationType} {session.stationName}</DialogDescription>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={saving}
          className="rounded-lg border app-shell-divider px-3 py-2 text-sm hover:bg-[var(--shell-hover)]"
        >
          {t("closeCaseDetails")}
        </button>
      </DialogHeader>

      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div className="min-w-0">
          <dt className="font-semibold text-[var(--shell-text-secondary)]">{t("colCustomerName")}</dt>
          <dd className="mt-1 break-words">{session.customerName || "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-semibold text-[var(--shell-text-secondary)]">{t("colCustomerPhone")}</dt>
          <dd className="mt-1 break-words"><bdi>{session.customerPhone || "—"}</bdi></dd>
        </div>
        <div className="col-span-full">
          <dt className="font-semibold text-[var(--shell-text-secondary)]">{t("colIssue")}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words">{session.sessionNotes || "—"}</dd>
        </div>
        <div className="col-span-full border-t app-shell-divider pt-4">
          <dt className="font-semibold text-[var(--shell-text-secondary)]">{t("amountPaid")}</dt>
          <dd className="mt-1 text-lg font-bold tabular-nums" aria-live="polite">{paidAmount}</dd>
        </div>
      </dl>

      <form onSubmit={savePayment} className="mt-3 space-y-2">
        <label className="block text-sm font-semibold" htmlFor="case-payment">{t("paymentAmountInput")}</label>
        <div className="flex flex-wrap gap-2">
          <input
            id="case-payment"
            inputMode="decimal"
            dir="ltr"
            value={paymentInput}
            disabled={saving}
            aria-invalid={error === "invalidPaymentAmount" || undefined}
            onChange={(event) => {
              setPaymentInput(event.target.value);
              setError(null);
            }}
            className="min-w-0 flex-1 rounded-lg border app-shell-divider px-3 py-2 text-sm"
          />
          <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {t("save")}
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-300 light:text-red-800">{t(error)}</p>}
      </form>
    </Dialog>
  );
}
