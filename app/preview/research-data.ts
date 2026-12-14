import {
  getLibraryEntries,
  removeLibraryEntry,
  replaceLibraryEntry,
  saveLibraryEntry,
  type StoredFile,
} from "../blog-data";
import { safeNavigationUrl } from "../safe-url";

export type ResearchItem = {
  id: string;
  title: string;
  summary: string;
  kind: "article" | "update" | "3d";
  href: string;
  files: StoredFile[];
};

export type ResearchDraft = Omit<ResearchItem, "id">;

const KINDS = new Set<ResearchItem["kind"]>(["article", "update", "3d"]);

function isKind(value: string): value is ResearchItem["kind"] {
  return KINDS.has(value as ResearchItem["kind"]);
}

export async function loadResearch(): Promise<ResearchItem[]> {
  const entries = await getLibraryEntries();
  return entries.flatMap((entry) => {
    if (entry.section !== "research" && entry.section !== "article") return [];
    const kind = isKind(entry.kind) ? entry.kind : entry.section === "article" ? "article" : "update";
    return [
      {
        id: entry.id,
        title: entry.title,
        summary: entry.content,
        kind,
        href: entry.href,
        files: entry.files,
      },
    ];
  });
}

export async function publishResearch(draft: ResearchDraft): Promise<ResearchItem> {
  const title = draft.title.trim();
  const summary = draft.summary.trim();
  const href = safeNavigationUrl(draft.href) ?? "";
  if (draft.href.trim() && !href) {
    throw new Error("Use a full http(s) URL or a path starting with /.");
  }

  if (!title || !summary) {
    throw new Error("Title and summary are required.");
  }

  if (!isKind(draft.kind)) {
    throw new Error("Kind must be article, update, or 3d.");
  }

  const saved = await saveLibraryEntry({
    section: draft.kind === "article" ? "article" : "research",
    title,
    content: summary,
    tag: draft.kind === "article" ? "Article" : "Research",
    kind: draft.kind,
    href,
    status: "",
    tags: [],
    issuer: "",
    recordedDate: "",
    imageUrl: draft.files.find((file) => file.contentType.startsWith("image/"))?.url ?? "",
    files: draft.files,
  });

  return {
    id: saved.id,
    title,
    summary,
    kind: draft.kind,
    href,
    files: draft.files,
  };
}

export async function updateResearch(id: string, draft: ResearchDraft): Promise<ResearchItem> {
  const title = draft.title.trim();
  const summary = draft.summary.trim();
  const href = safeNavigationUrl(draft.href) ?? "";
  if (draft.href.trim() && !href) {
    throw new Error("Use a full http(s) URL or a path starting with /.");
  }

  if (!title || !summary) {
    throw new Error("Title and summary are required.");
  }

  if (!isKind(draft.kind)) {
    throw new Error("Kind must be article, update, or 3d.");
  }

  await replaceLibraryEntry(id, {
    section: draft.kind === "article" ? "article" : "research",
    title,
    content: summary,
    tag: draft.kind === "article" ? "Article" : "Research",
    kind: draft.kind,
    href,
    status: "",
    tags: [],
    issuer: "",
    recordedDate: "",
    imageUrl: draft.files.find((file) => file.contentType.startsWith("image/"))?.url ?? "",
    files: draft.files,
  });

  return { id, title, summary, kind: draft.kind, href, files: draft.files };
}

export async function deleteResearch(id: string): Promise<void> {
  await removeLibraryEntry(id);
}
