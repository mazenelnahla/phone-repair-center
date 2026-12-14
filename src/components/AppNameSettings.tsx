import { useState, type FormEvent } from "react";
import { appConfig } from "../config/appConfig";
import { useLanguage } from "../context/LanguageContext";
import Button from "./ui/Button";
import Input from "./ui/Input";

export default function AppNameSettings() {
  const { isRtl, updateAppNames } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ success: boolean; text: string } | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = form.elements.namedItem("password") as HTMLInputElement;
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/app-name", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (response.status === 403) {
        setMessage({ success: false, text: isRtl ? "تحقق من كلمة مرور المسؤول." : "Check your administrator password." });
        return;
      }
      if (!response.ok) throw new Error();
      updateAppNames(await response.json());
      setMessage({ success: true, text: isRtl ? "تم حفظ اسم التطبيق." : "App name saved." });
    } catch {
      setMessage({ success: false, text: isRtl ? "تعذر حفظ اسم التطبيق." : "Could not save the app name." });
    } finally {
      password.value = "";
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} onChange={() => setMessage(null)}
      className="min-w-0 space-y-4 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 text-[var(--shell-text)]">
      <h2 className="font-semibold">{isRtl ? "اسم التطبيق" : "App name"}</h2>
      <fieldset disabled={saving} className="grid min-w-0 gap-4 text-sm md:grid-cols-2">
        <label className="grid min-w-0 gap-2">
          {isRtl ? "الاسم بالإنجليزية" : "English name"}
          <Input name="nameEn" dir="ltr" defaultValue={appConfig.appName} required maxLength={100} pattern=".*\S.*" />
        </label>
        <label className="grid min-w-0 gap-2">
          {isRtl ? "الاسم بالعربية" : "Arabic name"}
          <Input name="nameAr" dir="rtl" defaultValue={appConfig.appNameAr} required maxLength={100} pattern=".*\S.*" />
        </label>
        <label className="grid min-w-0 gap-2">
          {isRtl ? "كلمة مرور المسؤول" : "Administrator password"}
          <Input type="password" name="password" autoComplete="current-password" required />
        </label>
        <div className="flex flex-wrap items-center gap-3 self-end">
          <Button type="submit">{isRtl ? "حفظ اسم التطبيق" : "Save app name"}</Button>
          <span role="status" className={message?.success ? "status-success" : "text-red-400 light:text-red-700"}>{message?.text}</span>
        </div>
      </fieldset>
    </form>
  );
}
