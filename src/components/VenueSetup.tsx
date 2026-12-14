import { useState, type FormEvent } from "react";
import { AppLogo, appConfig } from "../config/appConfig";
import { useLanguage } from "../context/LanguageContext";
import { useSubscription } from "./LicenseGuard";

const inputClass = "w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white";

async function readIcon(file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose an icon smaller than 10 MB.");

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 256 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function VenueSetup({ needsAdmin }: { needsAdmin: boolean }) {
  const { isRtl } = useLanguage();
  const isHost = useSubscription()?.status.isHost !== false;
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const saveError = isRtl ? "تعذر حفظ الإعدادات. أعد تحميل التطبيق وحاول مرة أخرى." : "Could not save setup. Reload the app to check its status.";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (needsAdmin && form.get("password") !== form.get("confirmation")) {
      setError(isRtl ? "يجب أن تتطابق كلمتا المرور." : "The passwords must match.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      const file = form.get("icon");
      let icon;
      if (file instanceof File && file.name) {
        try {
          icon = await readIcon(file);
        } catch {
          throw new Error(isRtl ? "اختر صورة PNG أو JPEG أو ICO صالحة لا يتجاوز حجمها 10 ميغابايت." : "Choose a valid PNG, JPEG, or ICO image up to 10 MB.");
        }
      }

      const response = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: form.get("nameEn"),
          nameAr: form.get("nameAr"),
          username: form.get("username"),
          password: form.get("password"),
          icon,
        }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(isRtl ? saveError : result?.error || saveError);
      }
      window.location.reload();
    } catch (error) {
      setError(error instanceof TypeError || !(error instanceof Error) ? saveError : error.message);
      setSaving(false);
    }
  }

  if (!isHost) {
    return (
      <main className="min-h-screen bg-slate-950 p-4 text-slate-100 flex flex-col items-center justify-center gap-4">
        <p>{isRtl ? "أكمل إعداد مركز الصيانة على الكمبيوتر المضيف للمتابعة." : "Complete repair center setup on the host computer to continue."}</p>
        <button type="button" className="rounded-lg border border-slate-600 px-4 py-2" onClick={() => window.location.reload()}>
          {isRtl ? "إعادة المحاولة" : "Retry"}
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100 sm:p-8">
      <form onSubmit={submit} className="mx-auto max-w-xl space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <AppLogo />
          <h1 className="text-2xl font-semibold">{isRtl ? "إعداد مركز الصيانة" : "Repair Center setup"}</h1>
        </div>
        <fieldset disabled={saving} className="space-y-4">
          <label className="block space-y-1">
            <span>{isRtl ? "اسم مركز الصيانة بالإنجليزية" : "Repair Center name in English"}</span>
            <input name="nameEn" lang="en" dir="ltr" defaultValue={appConfig.appName} required maxLength={100} className={inputClass} autoFocus />
          </label>
          <label className="block space-y-1">
            <span>{isRtl ? "اسم مركز الصيانة بالعربية" : "Repair Center name in Arabic"}</span>
            <input name="nameAr" lang="ar" dir="rtl" defaultValue={appConfig.appNameAr} required maxLength={100} className={inputClass} />
          </label>
          <label className="block space-y-1">
            <span>{isRtl ? "شعار مركز الصيانة (اختياري)" : "Repair Center icon (optional)"}</span>
            <input name="icon" type="file" accept=".png,.jpg,.jpeg,.ico" className={inputClass} />
            <span className="block text-sm text-slate-300">{isRtl ? "اترك الحقل فارغًا لاستخدام الشعار الافتراضي." : "Leave blank to use the default icon."}</span>
          </label>
          {needsAdmin && (
            <>
              <label className="block space-y-1">
                <span>{isRtl ? "اسم مستخدم المسؤول" : "Administrator username"}</span>
                <input name="username" autoComplete="username" required maxLength={80} pattern="\S+" className={inputClass} />
              </label>
              <label className="block space-y-1">
                <span>{isRtl ? "كلمة مرور المسؤول" : "Administrator password"}</span>
                <input name="password" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />
                <span className="block text-sm text-slate-300">{isRtl ? "استخدم 8 أحرف على الأقل." : "Use at least 8 characters."}</span>
              </label>
              <label className="block space-y-1">
                <span>{isRtl ? "تأكيد كلمة المرور" : "Confirm password"}</span>
                <input name="confirmation" type="password" autoComplete="new-password" required className={inputClass} />
              </label>
            </>
          )}
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-60">
          {saving ? (isRtl ? "جارٍ الحفظ…" : "Saving…") : (isRtl ? "حفظ وفتح التطبيق" : "Save and open app")}
        </button>
      </form>
    </main>
  );
}
