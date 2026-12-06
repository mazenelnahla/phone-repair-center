import React from "react";

export function LoadingScreen({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--shell-chrome)] text-[var(--shell-text-muted)]">
      <div className="animate-pulse text-sm">{message}</div>
    </div>
  );
}

export default LoadingScreen;
