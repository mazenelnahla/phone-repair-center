import { useLanguage } from "../../context/LanguageContext";
import { useSubscription } from "../LicenseGuard";
import { KeyRound } from "./Icons";

const arabicPlans: Record<string, string> = {
  Weekly: "أسبوعية",
  Monthly: "شهرية",
  Yearly: "سنوية",
  Lifetime: "مدى الحياة",
};

export function SubscriptionSummary({
  collapsed = false,
  onOpen,
}: {
  collapsed?: boolean;
  onOpen?: () => void;
}) {
  const { language } = useLanguage();
  const subscription = useSubscription();
  if (!subscription) return null;

  const { status, openLicenseDialog } = subscription;
  const isAr = language === "ar";
  const title = isAr ? "الاشتراك" : "Subscription";
  const action = isAr ? "تحديث الخطة" : "Update Plan";
  const plan = status.planName
    ? (isAr ? arabicPlans[status.planName] ?? status.planName : status.planName)
    : title;
  const days = status.daysRemaining;
  const remaining = days == null
    ? (isAr ? "بلا تاريخ انتهاء" : "No expiration")
    : (isAr ? `الأيام المتبقية: ${new Intl.NumberFormat(language).format(days)}` : `${days} ${days === 1 ? "day" : "days"} remaining`);

  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openLicenseDialog();
      }}
      aria-label={`${title}, ${plan}, ${remaining}. ${action}`}
      title={collapsed ? `${plan} · ${remaining} · ${action}` : undefined}
      className={`app-shell-nav-item flex min-h-11 items-center gap-3 rounded-xl text-start text-sm ${
        collapsed ? "w-10 justify-center" : "w-full px-3 py-2"
      }`}
    >
      <KeyRound className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      {!collapsed && (
        <span className="min-w-0 space-y-1">
          <span className="block font-semibold">{title}</span>
          <span className="block text-xs text-[var(--shell-text-secondary)]">{plan} · {remaining}</span>
          <span className="block text-xs font-semibold text-[var(--shell-active-accent)]">{action}</span>
        </span>
      )}
    </button>
  );
}
