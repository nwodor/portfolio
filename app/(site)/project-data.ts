import {
  getLibraryEntries,
  removeLibraryEntry,
  replaceLibraryEntry,
  saveLibraryEntry,
  type StoredFile,
} from "../blog-data";
import { safeNavigationUrl } from "../safe-url";

export type PortfolioProject = {
  id: string;
  title: string;
  status: string;
  summary: string;
  tags: string[];
  href: string;
  wip: boolean;
  files: StoredFile[];
};

export type ProjectDraft = Omit<PortfolioProject, "id" | "wip">;

const REMOVED_PROJECT_IDS = new Set(["car-rental", "finsite"]);
const REMOVED_PROJECT_TITLES = new Set(["car rental website", "finsite"]);
const WIP_STATUS = /progress|development|wip/i;

export const seedProjects: PortfolioProject[] = [];

function isRemovedProject(project: Pick<PortfolioProject, "id" | "title">) {
  return (
    REMOVED_PROJECT_IDS.has(project.id) ||
    REMOVED_PROJECT_TITLES.has(project.title.trim().toLowerCase())
  );
}

export async function loadProjects(): Promise<PortfolioProject[]> {
  const entries = await getLibraryEntries();
  return entries.flatMap((entry) => {
    if (entry.section !== "project" || isRemovedProject(entry)) return [];
    const status = entry.status || "In progress";
    return [
      {
        id: entry.id,
        title: entry.title,
        status,
        summary: entry.content,
        tags: entry.tags,
        href: entry.href,
        wip: WIP_STATUS.test(status),
        files: entry.files,
      },
    ];
  });
}

function projectRecord(draft: ProjectDraft) {
  const title = draft.title.trim();
  const status = draft.status.trim();
  const summary = draft.summary.trim();
  const href = draft.href.trim();
  const tags = draft.tags.map((tag) => tag.trim()).filter(Boolean);

  if (!title || !summary) {
    throw new Error("Title and summary are required.");
  }

  const link = href ? (safeNavigationUrl(href) ?? "") : "";
  if (href && !link) {
    throw new Error("Use a full http(s) URL or a path starting with /.");
  }

  return {
    title,
    status,
    summary,
    href: link,
    tags,
    entry: {
      section: "project" as const,
      title,
      content: summary,
      tag: "Project",
      kind: "",
      href: link,
      status,
      tags,
      issuer: "",
      recordedDate: "",
      imageUrl: draft.files.find((file) => file.contentType.startsWith("image/"))?.url ?? "",
      files: draft.files,
    },
  };
}

function asProject(id: string, draft: ReturnType<typeof projectRecord>, files: StoredFile[]): PortfolioProject {
  return {
    id,
    title: draft.title,
    status: draft.status,
    summary: draft.summary,
    tags: draft.tags,
    href: draft.href,
    wip: WIP_STATUS.test(draft.status),
    files,
  };
}

export async function publishProject(draft: ProjectDraft): Promise<PortfolioProject> {
  const record = projectRecord(draft);
  const saved = await saveLibraryEntry(record.entry);
  return asProject(saved.id, record, draft.files);
}

export async function updateProject(id: string, draft: ProjectDraft): Promise<PortfolioProject> {
  const record = projectRecord(draft);
  await replaceLibraryEntry(id, record.entry);
  return asProject(id, record, draft.files);
}

export async function deleteProject(id: string): Promise<void> {
  await removeLibraryEntry(id);
}
