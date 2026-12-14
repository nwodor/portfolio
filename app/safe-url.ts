const storageHosts = new Set([
  "firebasestorage.googleapis.com",
  "portfolio-433e3.firebasestorage.app",
]);

function hasControlCharacter(value: string) {
  return /[\u0000-\u001f\u007f]/.test(value);
}

export function safeNavigationUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || hasControlCharacter(trimmed)) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function safeMediaUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || hasControlCharacter(trimmed)) return null;
  if (trimmed.startsWith("/preview/certificate-file?") && !trimmed.includes("\\")) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (!storageHosts.has(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
}
