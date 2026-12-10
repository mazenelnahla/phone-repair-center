import React, { useState, useEffect } from "react";
import { User, Mail, Lock, Check, CheckCircle, AlertCircle, Save, Palette, Type, Volume2 } from "lucide-react";
import Button from "./components/ui/Button";
import Input from "./components/ui/Input";
import Label from "./components/ui/Label";
import { useLanguage } from "./context/LanguageContext";
import { AVATAR_COLORS, getAvatarColorClass } from "./lib/avatarColors";
import {
  applyFontScale,
  DEFAULT_FONT_SCALE,
  getStoredFontScale,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
} from "./lib/fontScale";
import { setAlertsEnabledStorage, useAlertSoundsEnabled } from "./lib/requestNotifier";

export default function Profile() {
  const { language, setLanguage, t } = useLanguage();
  const isArabic = language === "ar";
  const alertsEnabled = useAlertSoundsEnabled();
  const userId = localStorage.getItem("user_id") || "";
  const initialName = localStorage.getItem("username") || "";
  const initialEmail = localStorage.getItem("email") || "";
  const initialColor = localStorage.getItem("avatarColor") || "emerald";
  const isAdmin = localStorage.getItem("isAdmin") === "true";

  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [avatarColor, setAvatarColor] = useState(initialColor);
  const [fontScale, setFontScale] = useState(getStoredFontScale);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setName(localStorage.getItem("username") || "");
    setEmail(localStorage.getItem("email") || "");
    setAvatarColor(localStorage.getItem("avatarColor") || "emerald");
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError(isArabic ? "يرجى إدخال الاسم." : "Enter your name.");
      return;
    }
    if (!email.trim()) {
      setError(isArabic ? "يرجى إدخال اسم المستخدم أو البريد الإلكتروني." : "Enter your username or email.");
      return;
    }
    if (password !== confirmPassword) {
      setError(isArabic ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const payload: { name: string; email: string; isAdmin: boolean; password?: string } = {
        name,
        email: email.trim(),
        isAdmin,
      };
      if (password) {
        payload.password = password;
      }

      const res = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      // Update local storage
      localStorage.setItem("username", name);
      localStorage.setItem("email", email.trim());
      localStorage.setItem("avatarColor", avatarColor);

      // Dispatch custom event to update navbar/sidebar immediately
      window.dispatchEvent(new Event("profile-updated"));

      setSuccess(isArabic ? "تم حفظ إعدادات الحساب." : "Profile settings saved.");
      setPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const cardClass = "min-w-0 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-context)] p-4 sm:p-5";
  const inputClass = "h-11 min-w-0 rounded-xl ps-10 pe-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--shell-active-accent)]";
  const iconClass = "pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--shell-text-muted)]";
  const preferenceClass = "flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-[var(--shell-border)] px-2 text-sm font-medium hover:bg-[var(--shell-hover)] aria-pressed:border-[var(--shell-active-accent)] aria-pressed:bg-[var(--shell-active-bg)] aria-pressed:text-[var(--shell-active-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--shell-active-accent)]";

  return (
    <div className="profile-settings mx-auto w-full max-w-6xl space-y-5">
      <div className="border-b app-shell-divider pb-4">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t("profileTitle")}</h1>
        <p className="mt-1 text-sm text-[var(--shell-text-muted)]">{t("profileSub")}</p>
      </div>

      <form onSubmit={handleSave} aria-busy={loading} className="profile-settings-grid grid items-start gap-4 sm:gap-5">
        <div className={`${cardClass} space-y-5`}>
          <div className="flex min-w-0 items-center gap-3">
            <div className={`avatar-circle flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold ${getAvatarColorClass(avatarColor)}`}>
              <span className="user-avatar-letter text-white">{name.trim().charAt(0).toUpperCase() || "U"}</span>
            </div>
            <div className="min-w-0">
              <p className="break-words font-semibold">{name.trim() || t("profile")}</p>
              <p className="text-sm text-[var(--shell-text-secondary)]">{isAdmin ? t("administrator") : t("userRole")}</p>
            </div>
          </div>

          <fieldset className="min-w-0">
            <legend className="flex items-center gap-2 text-sm font-semibold">
              <Palette className="h-4 w-4 shrink-0 text-[var(--shell-active-text)]" />
              {t("avatarColor")}
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => setAvatarColor(color.id)}
                  aria-label={color.label}
                  aria-pressed={avatarColor === color.id}
                  title={color.label}
                  className={`${preferenceClass} h-11 w-11`}
                >
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full ${color.bgClass}`}>
                    {avatarColor === color.id && <Check className="h-4 w-4 text-white" aria-hidden="true" />}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="min-w-0 border-t app-shell-divider pt-4">
            <legend className="sr-only">{t("language")}</legend>
            <p className="text-sm font-semibold" aria-hidden="true">{t("language")}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={preferenceClass}>
                {t("english")}
              </button>
              <button type="button" onClick={() => setLanguage("ar")} aria-pressed={language === "ar"} className={preferenceClass}>
                {t("arabic")}
              </button>
            </div>
          </fieldset>
          <section aria-labelledby="profile-font-heading" className="border-t app-shell-divider pt-4">
            <h2 id="profile-font-heading" className="text-sm font-semibold">
              <label htmlFor="profile-font-scale" className="flex items-center gap-2">
                <Type className="h-4 w-4 shrink-0 text-[var(--shell-active-text)]" aria-hidden="true" />
                {isArabic ? "حجم خط الواجهة" : "Display Font Size"}
              </label>
            </h2>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="profile-font-scale"
                type="range"
                min={MIN_FONT_SCALE}
                max={MAX_FONT_SCALE}
                step={5}
                value={fontScale}
                aria-valuetext={`${fontScale}%`}
                onChange={(event) => setFontScale(applyFontScale(Number(event.target.value)))}
                className="min-w-0 flex-1 accent-[var(--shell-active-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--shell-active-accent)]"
              />
              <bdi className="shrink-0 text-sm font-semibold tabular-nums">{fontScale}%</bdi>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[95, DEFAULT_FONT_SCALE, 110, 120].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={fontScale === preset}
                  onClick={() => setFontScale(applyFontScale(preset))}
                  className={`${preferenceClass} flex-1 basis-14 tabular-nums`}
                >
                  <bdi>{preset}%</bdi>
                </button>
              ))}
            </div>
          </section>
          <section aria-labelledby="profile-sounds-heading" className="border-t app-shell-divider pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="profile-sounds-heading" className="flex items-center gap-2 text-sm font-semibold">
                <Volume2 className="h-4 w-4 shrink-0 text-[var(--shell-active-text)]" aria-hidden="true" />
                {isArabic ? "أصوات التنبيهات" : "Alert sounds"}
              </h2>
              <button
                type="button"
                role="switch"
                aria-labelledby="profile-sounds-heading"
                aria-checked={alertsEnabled}
                onClick={() => setAlertsEnabledStorage(!alertsEnabled)}
                className={`${preferenceClass} min-w-16 aria-checked:border-[var(--shell-active-accent)] aria-checked:bg-[var(--shell-active-bg)] aria-checked:text-[var(--shell-active-text)]`}
              >
                {alertsEnabled ? (isArabic ? "مفعّل" : "On") : (isArabic ? "مكتوم" : "Muted")}
              </button>
            </div>
          </section>
        </div>

        <div className={`${cardClass} profile-settings-details space-y-5`}>
          <section aria-labelledby="profile-account-heading" className="space-y-3">
            <h2 id="profile-account-heading" className="text-base font-semibold">
              {isArabic ? "بيانات الحساب" : "Account details"}
            </h2>
            <div className="profile-settings-fields grid gap-4">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="name">{t("fullName")}</Label>
                <div className="relative min-w-0">
                  <User className={iconClass} aria-hidden="true" />
                  <Input id="name" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required />
                </div>
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="email">{t("loginLabel")}</Label>
                <div className="relative min-w-0">
                  <Mail className={iconClass} aria-hidden="true" />
                  <Input id="email" name="email" type="text" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} required />
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="profile-password-heading" className="space-y-3 border-t app-shell-divider pt-4">
            <div>
              <h2 id="profile-password-heading" className="text-base font-semibold">{t("changePassword")}</h2>
              <p id="profile-password-hint" className="mt-1 text-sm text-[var(--shell-text-muted)]">{t("passwordLeaveBlank")}</p>
            </div>
            <div className="profile-settings-fields grid gap-4">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="password">{t("newPassword")}</Label>
                <div className="relative min-w-0">
                  <Lock className={iconClass} aria-hidden="true" />
                  <Input id="password" name="password" type="password" autoComplete="new-password" aria-describedby="profile-password-hint" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
                </div>
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
                <div className="relative min-w-0">
                  <Lock className={iconClass} aria-hidden="true" />
                  <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} />
                </div>
              </div>
            </div>
          </section>

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 light:text-red-700">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{error}</span>
            </p>
          )}
          {success && (
            <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300 light:text-emerald-800">
              <CheckCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{success}</span>
            </p>
          )}

          <div className="flex justify-end border-t app-shell-divider pt-4">
            <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto">
              <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
              {loading ? (isArabic ? "جارٍ الحفظ…" : "Saving…") : t("saveChanges")}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
