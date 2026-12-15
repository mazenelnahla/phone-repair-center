import { useEffect, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { Check, Copy, Globe } from "./Icons";

export function NetworkAddress() {
  const { isRtl: isAr } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs hover:bg-[var(--shell-hover)]"
      >
        <Globe className="h-3.5 w-3.5" />
        {isAr ? "عرض عنوان IP" : "View IP Address"}
        <span className="ms-auto" aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      {expanded && <NetworkUrls />}
    </div>
  );
}

function NetworkUrls() {
  const { isRtl: isAr } = useLanguage();
  const [networkUrls, setNetworkUrls] = useState<string[]>([]);
  const [copyResult, setCopyResult] = useState<{ url: string; copied: boolean } | null>(null);
  const copyLabel = isAr ? "نسخ الرابط الكامل" : "Copy full URL";
  const copiedLabel = isAr ? "تم نسخ الرابط" : "URL copied";
  const copyError = isAr ? "تعذر نسخ الرابط" : "Could not copy URL";

  useEffect(() => {
    if (!copyResult) return;
    const timeout = window.setTimeout(() => setCopyResult(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [copyResult]);

  const copyNetworkUrl = async (url: string, button: HTMLButtonElement) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyResult({ url, copied: true });
    } catch {
      // Browsers may disable the Clipboard API on local HTTP addresses.
      const field = document.createElement("textarea");
      field.value = url;
      field.readOnly = true;
      field.style.cssText = "position: fixed; top: 0; left: 0; opacity: 0;";
      document.body.append(field);
      try {
        field.select();
        setCopyResult({ url, copied: document.execCommand("copy") });
      } catch {
        setCopyResult({ url, copied: false });
      } finally {
        field.remove();
        button.focus({ preventScroll: true });
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const refreshAddresses = async () => {
      try {
        const response = await fetch("/api/local-network", { signal: controller.signal });
        if (!response.ok) return;
        const addresses: string[] = await response.json();
        if (controller.signal.aborted) return;
        setNetworkUrls(addresses.map((address) => {
          const url = new URL("/", window.location.origin);
          url.hostname = address;
          return url.origin;
        }));
      } catch {
        // Keep the current addresses if a refresh fails.
      }
    };
    void refreshAddresses();
    const interval = window.setInterval(refreshAddresses, 10000);
    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="px-2.5 pb-2 text-[var(--shell-text-secondary)]">
      <div className="max-h-20 space-y-1 overflow-y-auto shell-scroll">
        {networkUrls.length ? networkUrls.map((url) => (
          <div key={url} className="flex items-center gap-1">
            <code dir="ltr" className="min-w-0 select-all break-all text-xs">{url}</code>
            <button
              type="button"
              className="app-shell-btn grid h-6 w-6 shrink-0 place-items-center rounded-md"
              aria-label={`${copyLabel} ${url}`}
              title={copyResult?.url === url ? (copyResult.copied ? copiedLabel : copyError) : copyLabel}
              onClick={(event) => void copyNetworkUrl(url, event.currentTarget)}
            >
              {copyResult?.url === url && copyResult.copied
                ? <Check className="h-3.5 w-3.5" aria-hidden="true" />
                : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        )) : (
          <span className="text-xs">{isAr ? "لا يوجد عنوان متاح" : "No address available"}</span>
        )}
      </div>
      <span role="status" className="sr-only">{copyResult ? (copyResult.copied ? copiedLabel : copyError) : ""}</span>
    </div>
  );
}
