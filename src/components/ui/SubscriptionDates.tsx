import { useLanguage } from "../../context/LanguageContext";
import type { LicenseStatus } from "../LicenseGuard";

export function SubscriptionDates({ status }: { status: LicenseStatus }) {
  const { isRtl } = useLanguage();
  if (!status.activatedAt && status.expiresAt === undefined) return null;

  const formatter = new Intl.DateTimeFormat(isRtl ? "ar-EG" : "en-GB", {
    calendar: "gregory",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  function date(value?: string | null) {
    if (value === null) return isRtl ? "بلا تاريخ انتهاء" : "No expiration";
    if (!value || !Number.isFinite(Date.parse(value))) return "—";
    return <time dateTime={value}>{formatter.format(new Date(value))}</time>;
  }

  return (
    <span className="grid gap-1 py-1 text-xs tabular-nums">
      <span className="flex flex-wrap justify-between gap-x-2">
        <span>{isRtl ? "البداية" : "Start"}</span>
        {date(status.activatedAt)}
      </span>
      <span className="flex flex-wrap justify-between gap-x-2">
        <span>{isRtl ? "النهاية" : "End"}</span>
        {date(status.expiresAt)}
      </span>
    </span>
  );
}
