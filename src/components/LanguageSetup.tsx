import { AppLogo } from "../config/appConfig";
import type { Language } from "../context/LanguageContext";

export default function LanguageSetup({ onSelect }: { onSelect: (language: Language) => void }) {
  const buttonClass = "min-h-12 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-5 py-3 font-semibold text-[var(--shell-text)] hover:bg-[var(--shell-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500";

  return (
    <main className="app-shell-workspace flex min-h-dvh items-center justify-center p-4">
      <section className="app-shell-panel w-full max-w-md space-y-6 p-6 text-center sm:p-8">
        <AppLogo className="mx-auto h-12 w-12" iconClassName="h-7 w-7" />
        <h1 className="text-xl font-semibold text-[var(--shell-text)]">
          <span lang="en" className="block">Choose your language</span>
          <span lang="ar" dir="rtl" className="mt-1 block">اختر لغتك</span>
        </h1>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" lang="en" onClick={() => onSelect("en")} className={buttonClass}>English</button>
          <button type="button" lang="ar" dir="rtl" onClick={() => onSelect("ar")} className={buttonClass}>العربية</button>
        </div>
      </section>
    </main>
  );
}
