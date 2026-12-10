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

const wholeNumberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatWholeNumber(value: number): string {
  return wholeNumberFormatter.format(value);
}

export function formatPayment(paidPiastres: number, language: "en" | "ar"): string {
  return new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(paidPiastres / 100);
}
