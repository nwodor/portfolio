import {
  getLibraryEntries,
  removeLibraryEntry,
  replaceLibraryEntry,
  saveLibraryEntry,
  type StoredFile,
} from "../blog-data";
import { safeNavigationUrl } from "../safe-url";

export type CertificateItem = {
  id: string;
  title: string;
  issuer: string;
  date: string;
  href: string;
  files: StoredFile[];
};

export type CertificateDraft = Omit<CertificateItem, "id">;

export async function loadCertificates(): Promise<CertificateItem[]> {
  const entries = await getLibraryEntries();
  return entries.flatMap((entry) => {
    if (entry.section !== "certificate") return [];
    return [
      {
        id: entry.id,
        title: entry.title,
        issuer: entry.issuer,
        date: entry.recordedDate,
        href: entry.href,
        files: entry.files,
      },
    ];
  });
}

export async function publishCertificate(draft: CertificateDraft): Promise<CertificateItem> {
  const title = draft.title.trim();
  const issuer = draft.issuer.trim();
  const date = draft.date.trim();
  const href = safeNavigationUrl(draft.href) ?? "";
  if (draft.href.trim() && !href) {
    throw new Error("Use a full http(s) URL or a path starting with /.");
  }

  if (!title || !issuer) {
    throw new Error("Title and issuer are required.");
  }

  const saved = await saveLibraryEntry({
    section: "certificate",
    title,
    content: issuer,
    tag: "Certificate",
    kind: "",
    href,
    status: "",
    tags: [],
    issuer,
    recordedDate: date,
    imageUrl: draft.files.find((file) => file.contentType.startsWith("image/"))?.url ?? "",
    files: draft.files,
  });

  return { id: saved.id, title, issuer, date, href, files: draft.files };
}

export async function updateCertificate(id: string, draft: CertificateDraft): Promise<CertificateItem> {
  const title = draft.title.trim();
  const issuer = draft.issuer.trim();
  const date = draft.date.trim();
  const href = safeNavigationUrl(draft.href) ?? "";
  if (draft.href.trim() && !href) {
    throw new Error("Use a full http(s) URL or a path starting with /.");
  }

  if (!title || !issuer) {
    throw new Error("Title and issuer are required.");
  }

  await replaceLibraryEntry(id, {
    section: "certificate",
    title,
    content: issuer,
    tag: "Certificate",
    kind: "",
    href,
    status: "",
    tags: [],
    issuer,
    recordedDate: date,
    imageUrl: draft.files.find((file) => file.contentType.startsWith("image/"))?.url ?? "",
    files: draft.files,
  });

  return { id, title, issuer, date, href, files: draft.files };
}

export async function deleteCertificate(id: string): Promise<void> {
  await removeLibraryEntry(id);
}
