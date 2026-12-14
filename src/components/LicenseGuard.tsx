import { useLanguage } from "../context/LanguageContext";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { KeyRound, Copy, Check, ShieldAlert, Sparkles, X } from "lucide-react";

export interface LicenseStatus {
  licensed: boolean;
  status: "active" | "expired" | "missing" | "tampered";
  machineId: string;
  isHost?: boolean;
  planName?: string;
  customerName?: string;
  activatedAt?: string;
  expiresAt?: string | null;
  daysRemaining?: number | null;
}

const plans = { Weekly: "أسبوعية", Monthly: "شهرية", Yearly: "سنوية", Lifetime: "مدى الحياة" };

const SubscriptionContext = createContext<{
  status: LicenseStatus;
  openLicenseDialog: () => void;
} | null>(null);

export function useSubscription() {
  return useContext(SubscriptionContext);
}

export function LicenseGuard({ children }: { children: React.ReactNode }) {
  const { t, isRtl } = useLanguage();
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [licenseKey, setLicenseKey] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("Monthly");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copiedRequest, setCopiedRequest] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const activationVersion = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const isChecking = status === null;
  const isHost = status?.isHost !== false;
  const isActive = status?.licensed === true;
  const isExpired = status?.status === "expired";
  const isSwitchMode = isActive && showModal;

  useEffect(() => {
    if (!isChecking && !isActive && isHost) return;

    const controller = new AbortController();
    let checking = false;
    const checkStatus = async () => {
      if (checking) return;
      checking = true;
      const version = activationVersion.current;
      const isCurrent = () => !controller.signal.aborted && version === activationVersion.current;
      try {
        const response = await fetch("/api/license/status", { signal: controller.signal });
        if (!response.ok) throw new Error("License status unavailable");
        const nextStatus: LicenseStatus = await response.json();
        if (!isCurrent()) return;
        if (nextStatus.status === "tampered") setShowModal(false);
        setStatus(nextStatus);
      } catch {
        if (isCurrent()) {
          setStatus((previous) => ({ licensed: false, status: "missing", machineId: "", isHost: previous?.isHost }));
        }
      } finally {
        checking = false;
      }
    };

    if (isChecking) void checkStatus();
    const timer = !isChecking ? window.setInterval(checkStatus, 2000) : undefined;
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [isChecking, isActive, isHost]);

  const openLicenseDialog = () => {
    const plan = status?.planName;
    setSelectedPlan(plan && Object.keys(plans).includes(plan) ? plan : "Monthly");
    setLicenseKey("");
    setError("");
    setShowModal(true);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isSwitchMode || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [isSwitchMode]);

  const requestCode = status?.machineId
    ? `REQ-${selectedPlan.toUpperCase()}-${status.machineId}`
    : "";

  const handleCopyRequestCode = async () => {
    if (!requestCode) return;
    try {
      await navigator.clipboard.writeText(requestCode);
      setCopiedRequest(true);
      setTimeout(() => setCopiedRequest(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      setError(isRtl ? "أدخل مفتاح ترخيص الاشتراك." : "Please enter your subscription license key.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licenseKey: licenseKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(isRtl ? "تعذر تفعيل الاشتراك. تحقق من مفتاح الترخيص وحاول مرة أخرى." : data.error || "Invalid license key.");
        return;
      }
      activationVersion.current += 1;
      setStatus(data);
      setLicenseKey("");
      setShowModal(false);
    } catch {
      setError(isRtl ? "تعذر الاتصال بخدمة التراخيص." : "Failed to connect to license service.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === null) {
    return (
      <div className="min-h-screen bg-[#f5f3ee] text-stone-600 flex items-center justify-center font-sans">
        <div className="animate-pulse text-sm">{isRtl ? "جارٍ التحقق من ترخيص الاشتراك…" : "Verifying subscription license…"}</div>
      </div>
    );
  }

  if (!isHost && !isActive) {
    return (
      <main className="min-h-screen bg-[#f5f3ee] text-stone-800 flex items-center justify-center p-4">
        <p>{isRtl ? "فعّل الاشتراك على الكمبيوتر المضيف للمتابعة." : "Activate the subscription on the host computer to continue."}</p>
      </main>
    );
  }

  const updateTitle = isRtl ? "تحديث الاشتراك" : "Update Subscription";
  const title = isSwitchMode
    ? updateTitle
    : isExpired
      ? (isRtl ? "انتهى الاشتراك" : "Subscription Expired")
      : (isRtl ? "تفعيل الاشتراك" : "Activate Subscription");

  const dialogCard = (
    <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white shadow-xl p-4 sm:p-5 space-y-4 relative">
      {isSwitchMode && (
        <button
          type="button"
          onClick={() => setShowModal(false)}
          aria-label={t("cancel")}
          className="absolute top-4 end-4 p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
        <div className="flex items-start gap-3.5">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              isExpired
                ? "bg-amber-50 border-amber-200 text-amber-600"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            {isExpired ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <KeyRound className="h-6 w-6" />
            )}
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-stone-900 tracking-tight">
              {title}
            </h1>
            <p className="text-xs leading-relaxed text-stone-600">
              {isSwitchMode
                ? (isRtl ? "اختر خطة للحصول على رمز الطلب، ثم أدخل مفتاح الترخيص الخاص بها." : "Choose a plan to get its request code, then enter the signed key for that plan.")
                : isExpired
                  ? (isRtl ? "تواصل مع الدعم للحصول على مفتاح ترخيص جديد." : "Contact support for a new license key.")
                  : (isRtl ? `أدخل مفتاح ترخيص الاشتراك لفتح ${t("appName")}.` : `Enter your subscription license key to unlock ${t("appName")}.`)}
            </p>
          </div>
        </div>

        <form onSubmit={handleActivate} className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-stone-700">
              {isRtl ? "خطة الاشتراك" : "Subscription Plan"}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.entries(plans).map(([plan, arabicLabel]) => (
                <button
                  key={plan}
                  type="button"
                  aria-pressed={selectedPlan === plan}
                  onClick={() => setSelectedPlan(plan)}
                  className={`py-2 rounded-xl border text-xs font-semibold transition-all ${
                    selectedPlan === plan
                      ? "border-slate-500 bg-slate-50 text-slate-700"
                      : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900 hover:border-stone-300"
                  }`}
                >
                  {isRtl ? arabicLabel : plan}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <div className="flex items-center justify-between text-xs text-stone-600">
              <span className="font-medium text-slate-800">{isRtl ? "رمز الطلب (أرسله إلى البائع)" : "Request Code (Send to Seller)"}</span>
              <button
                type="button"
                onClick={handleCopyRequestCode}
                disabled={!requestCode}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors ${
                  copiedRequest ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                }`}
              >
                {copiedRequest ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedRequest ? (isRtl ? "تم النسخ" : "Copied") : (isRtl ? "نسخ" : "Copy")}</span>
              </button>
            </div>
            <div dir="ltr" className="text-start font-mono text-sm text-stone-900 tracking-wider select-all break-all">
              {requestCode}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="subscription-license-key" className="block text-xs font-medium text-stone-700">
              {isRtl ? "مفتاح الترخيص" : "License Key"}
            </label>
            <textarea
              id="subscription-license-key"
              dir="ltr"
              rows={2}
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="PS2..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-mono text-stone-900 placeholder-stone-400 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 transition-all"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>{submitting ? (isRtl ? "جارٍ التفعيل…" : "Activating…") : isSwitchMode ? (isRtl ? "تحديث الخطة" : "Update Plan") : (isRtl ? "تفعيل الترخيص" : "Activate License")}</span>
          </button>
        </form>
      </div>
  );

  if (isActive) {
    return (
      <SubscriptionContext.Provider value={{ status, openLicenseDialog }}>
        {children}
        {isSwitchMode && (
          <dialog
            ref={dialogRef}
            aria-label={updateTitle}
            onCancel={(event) => {
              event.preventDefault();
              setShowModal(false);
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-transparent p-0 font-sans text-stone-900 backdrop:bg-black/40 backdrop:backdrop-blur-sm"
          >
            {dialogCard}
          </dialog>
        )}
      </SubscriptionContext.Provider>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f3ee] text-stone-900 flex items-center justify-center p-4 font-sans">
      {status.status === "tampered" && !showModal ? (
        <section className="w-full max-w-md space-y-4 rounded-2xl border border-red-200 bg-white p-5 shadow-xl">
          <ShieldAlert aria-hidden="true" className="h-6 w-6 text-red-700" />
          <h1 className="text-xl font-semibold">
            {isRtl ? "تم حظر الترخيص" : "License Blocked"}
          </h1>
          <p role="alert" className="text-sm text-stone-700">
            {isRtl
              ? "تم اكتشاف تلاعب غير مصرح به في الترخيص. تم حظر ترخيصك. تواصل مع البائع."
              : "Unauthorized license tampering was detected. Your license has been blocked. Contact the seller."}
          </p>
          <button
            type="button"
            onClick={openLicenseDialog}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {isRtl ? "حسنًا، فهمت" : "Okay, I understand"}
          </button>
        </section>
      ) : dialogCard}
    </div>
  );
}
