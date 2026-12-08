export function parsePayment(input: string): number | null {
  const normalized = input.trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace("٫", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const [pounds, piastres = ""] = normalized.split(".");
  const amount = Number(pounds + piastres.padEnd(2, "0"));
  return Number.isSafeInteger(amount) ? amount : null;
}

export function formatPayment(paidPiastres: number, language: "en" | "ar"): string {
  return new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency: "EGP",
  }).format(paidPiastres / 100);
}
