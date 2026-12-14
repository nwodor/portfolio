"use client";

import { useState, useSyncExternalStore } from "react";
import AdminGate from "./AdminGate";
import PreviewDock from "./PreviewDock";
import PreviewHeader from "./PreviewHeader";

const themeKey = "nwodor.preview.theme";
const prefersDark = "(prefers-color-scheme: dark)";
type Theme = "light" | "dark";

// Apply the preference before the browser paints the server-rendered content.
const firstPaint = `(() => {
  let value;
  try { value = localStorage.getItem("${themeKey}"); } catch {}
  document.currentScript.parentElement.dataset.theme =
    value === "light" || value === "dark" ? value :
    matchMedia("${prefersDark}").matches ? "dark" : "light";
})();`;

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Private browsing can disable site storage.
  }
  return matchMedia(prefersDark).matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const system = matchMedia(prefersDark);
  system.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener(themeKey, onChange);
  return () => {
    system.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener(themeKey, onChange);
  };
}

export default function PreviewShell({
  children,
  fontClass,
}: {
  children: React.ReactNode;
  fontClass: string;
}) {
  const preferred = useSyncExternalStore(subscribe, readTheme, () => "light");
  const [temporaryTheme, setTemporaryTheme] = useState<Theme | null>(null);
  const theme = temporaryTheme ?? preferred;

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem(themeKey, next);
      // Storage events only reach other tabs. Notify this tab as well.
      window.dispatchEvent(new Event(themeKey));
    } catch {
      // The selection still lasts for this visit.
      setTemporaryTheme(next);
    }
  }

  return (
    <div className={`nwodor-preview ${fontClass}`} data-theme={theme} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: firstPaint }} />
      <div className="nwodor-column">
        <PreviewHeader dark={theme === "dark"} onToggle={toggleTheme} />
        <main id="preview-content">{children}</main>
      </div>
      <PreviewDock />
      <AdminGate />
    </div>
  );
}
