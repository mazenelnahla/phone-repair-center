import type { ClipboardEvent } from "react";

export function customerPhoneProps(isArabic: boolean, value: string, setValue: (phone: string) => void) {
  return {
    type: "tel",
    inputMode: "numeric" as const,
    autoComplete: "tel-national",
    dir: "ltr",
    required: true,
    maxLength: 11,
    pattern: "01[0-9]{9}",
    title: isArabic ? "أدخل 11 رقمًا تبدأ بـ 01" : "Enter 11 digits starting with 01",
    value: value || "01",
    onChange(event: React.ChangeEvent<HTMLInputElement>) {
      const next = event.currentTarget.value;
      if (!next) setValue("01");
      else if (/^01[0-9]{0,9}$/.test(next)) setValue(next);
    },
    onPaste(event: ClipboardEvent<HTMLInputElement>) {
      // Reject long pastes before maxLength silently truncates the number.
      const pasted = event.clipboardData.getData("text");
      if (/^01[0-9]{9}$/.test(pasted)) {
        event.preventDefault();
        setValue(pasted);
        return;
      }
      const { selectionStart, selectionEnd, value: current } = event.currentTarget;
      const selected = (selectionEnd ?? 0) - (selectionStart ?? 0);
      if (current.length - selected + pasted.length > 11) {
        event.preventDefault();
      }
    },
  };
}
