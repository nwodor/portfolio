import { readdirSync } from "node:fs";
import path from "node:path";

export type FolderCertificate = {
  name: string;
  title: string;
  href: string;
  kind: "pdf" | "image" | "file";
};

const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg"]);

function titleFrom(filename: string) {
  const stem = filename.replace(/\.[^.]+$/u, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return stem.replace(/\s+cert(?:ificate)?$/i, "").trim() || stem;
}

function kindFrom(filename: string): FolderCertificate["kind"] {
  const extension = path.extname(filename).toLowerCase();
  if (extension === ".pdf") return "pdf";
  if (imageExtensions.has(extension)) return "image";
  return "file";
}

export function certificateDirectory() {
  return path.join(process.cwd(), "certificates");
}

export function listFolderCertificates(): FolderCertificate[] {
  let names: string[] = [];
  try {
    names = readdirSync(certificateDirectory(), { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }

  return names.map((name) => ({
    name,
    title: titleFrom(name),
    href: `/preview/certificate-file?name=${encodeURIComponent(name)}`,
    kind: kindFrom(name),
  }));
}
