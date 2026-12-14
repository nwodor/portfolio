import { getApps, initializeApp } from "firebase/app";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

export type StoredFile = {
  name: string;
  url: string;
  contentType: string;
  size: number;
};

export type LibrarySection = "blog" | "article" | "research" | "project" | "certificate";

export type Post = {
  id: string;
  title: string;
  tag: string;
  content: string;
  contentHtml?: string;
  imageUrl?: string;
  date: string;
  section?: LibrarySection;
  files?: StoredFile[];
};

export type LibraryEntry = {
  id: string;
  section: LibrarySection;
  title: string;
  content: string;
  tag: string;
  kind: string;
  href: string;
  status: string;
  tags: string[];
  issuer: string;
  recordedDate: string;
  imageUrl: string;
  files: StoredFile[];
  date: string;
};

export const DEFAULT_POST_IMAGE = "/img/article-workspace.jpg";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyAR763_rkNDoRUWSa5krBgbYY6MQ0bp1Jg",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "portfolio-433e3.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "portfolio-433e3",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "portfolio-433e3.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "90818969374",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:90818969374:web:cad68255161b54609e530f",
};

export function getPostPreview(post: Pick<Post, "content" | "contentHtml">) {
  const source = post.contentHtml || post.content;
  return source.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function getPublicPostImageSrc(imageUrl?: string) {
  const src = imageUrl?.trim() ?? "";
  return src || DEFAULT_POST_IMAGE;
}

export function getSocialPostImageSrc(imageUrl?: string) {
  const src = imageUrl?.trim() ?? "";
  if (!src || src.startsWith("data:image/")) return DEFAULT_POST_IMAGE;
  return src;
}

const SECTIONS = new Set<LibrarySection>(["blog", "article", "research", "project", "certificate"]);
const LIBRARY_PREFIX = "nwodor-library:";

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readFiles(value: unknown): StoredFile[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const file = entry as Record<string, unknown>;
    const url = readString(file.url);
    const name = readString(file.name);
    if (!url || !name) return [];
    return [
      {
        name,
        url,
        contentType: readString(file.contentType) || "application/octet-stream",
        size: typeof file.size === "number" && Number.isFinite(file.size) ? file.size : 0,
      },
    ];
  });
}

function readTags(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((tag) => {
    const trimmed = readString(tag);
    return trimmed ? [trimmed] : [];
  });
}

function readSection(value: unknown): LibrarySection {
  return typeof value === "string" && SECTIONS.has(value as LibrarySection)
    ? (value as LibrarySection)
    : "blog";
}

function formatDate(value: unknown) {
  const createdAt = value as { toDate?: () => Date } | undefined;
  return (
    createdAt?.toDate?.().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) ?? "New"
  );
}

function firestoreApp() {
  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
}

function isPermissionDenied(error: unknown) {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      String((error as { code: unknown }).code).includes("permission-denied"),
  );
}

function libraryMarker(draft: Omit<LibraryEntry, "id" | "date">) {
  return (
    LIBRARY_PREFIX +
    JSON.stringify({
      section: draft.section,
      kind: draft.kind,
      href: draft.href,
      status: draft.status,
      tags: draft.tags,
      issuer: draft.issuer,
      recordedDate: draft.recordedDate,
      files: draft.files,
    })
  );
}

function readMarker(value: unknown) {
  const html = readString(value);
  if (!html.startsWith(LIBRARY_PREFIX)) return null;
  try {
    const parsed = JSON.parse(html.slice(LIBRARY_PREFIX.length)) as Record<string, unknown>;
    const section = readSection(parsed.section);
    if (section === "blog" && parsed.section !== "blog") return null;
    return parsed;
  } catch {
    return null;
  }
}

async function readLibrary(): Promise<LibraryEntry[]> {
  const db = getFirestore(firestoreApp());
  const snapshot = await getDocsFromServer(
    query(collection(db, "posts"), orderBy("createdAt", "desc")),
  );

  return snapshot.docs.map((entry) => {
    const data = entry.data() as Record<string, unknown>;
    const marker = readMarker(data.contentHtml);
    return {
      id: entry.id,
      section: marker ? readSection(marker.section) : readSection(data.section),
      title: readString(data.title) || "Untitled",
      content: readString(data.content),
      tag: readString(data.tag) || "Blog",
      kind: marker ? readString(marker.kind) : readString(data.kind),
      href: marker ? readString(marker.href) : readString(data.href),
      status: marker ? readString(marker.status) : readString(data.status),
      tags: marker ? readTags(marker.tags) : readTags(data.tags),
      issuer: marker ? readString(marker.issuer) : readString(data.issuer),
      recordedDate: marker ? readString(marker.recordedDate) : readString(data.recordedDate),
      imageUrl: readString(data.imageUrl),
      files: marker ? readFiles(marker.files) : readFiles(data.files),
      date: formatDate(data.createdAt),
    };
  });
}

export async function getLibraryEntries(): Promise<LibraryEntry[]> {
  try {
    return await readLibrary();
  } catch {
    return [];
  }
}

export async function saveLibraryEntry(
  draft: Omit<LibraryEntry, "id" | "date">,
): Promise<LibraryEntry> {
  const db = getFirestore(firestoreApp());
  const createdAt = serverTimestamp();
  let created;
  try {
    created = await addDoc(collection(db, "posts"), {
      section: draft.section,
      title: draft.title,
      tag: draft.tag,
      content: draft.content,
      contentHtml: "",
      imageUrl: draft.imageUrl,
      files: draft.files,
      kind: draft.kind,
      href: draft.href,
      status: draft.status,
      tags: draft.tags,
      issuer: draft.issuer,
      recordedDate: draft.recordedDate,
      createdAt,
    });
  } catch (error) {
    if (!isPermissionDenied(error)) throw error;
    created = await addDoc(collection(db, "posts"), {
      title: draft.title,
      tag: draft.tag,
      content: draft.content,
      contentHtml: libraryMarker(draft),
      imageUrl: draft.imageUrl,
      createdAt: serverTimestamp(),
    });
  }

  return {
    ...draft,
    id: created.id,
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };
}

function libraryFields(draft: Omit<LibraryEntry, "id" | "date">) {
  return {
    section: draft.section,
    title: draft.title,
    tag: draft.tag,
    content: draft.content,
    contentHtml: "",
    imageUrl: draft.imageUrl,
    files: draft.files,
    kind: draft.kind,
    href: draft.href,
    status: draft.status,
    tags: draft.tags,
    issuer: draft.issuer,
    recordedDate: draft.recordedDate,
  };
}

export async function replaceLibraryEntry(
  id: string,
  draft: Omit<LibraryEntry, "id" | "date">,
): Promise<void> {
  const db = getFirestore(firestoreApp());
  const entry = doc(db, "posts", id);
  try {
    await updateDoc(entry, libraryFields(draft));
  } catch (error) {
    if (!isPermissionDenied(error)) throw error;
    await updateDoc(entry, {
      title: draft.title,
      tag: draft.tag,
      content: draft.content,
      contentHtml: libraryMarker(draft),
      imageUrl: draft.imageUrl,
    });
  }
}

export async function removeLibraryEntry(id: string): Promise<void> {
  const db = getFirestore(firestoreApp());
  await deleteDoc(doc(db, "posts", id));
}

export async function attachLibraryFiles(id: string, files: StoredFile[], imageUrl: string): Promise<void> {
  const db = getFirestore(firestoreApp());
  await updateDoc(doc(db, "posts", id), { files, imageUrl });
}

export async function getPublishedPosts(): Promise<Post[]> {
  const entries = await getLibraryEntries();
  return entries
    .filter((entry) => entry.section === "blog")
    .map((entry) => ({
      id: entry.id,
      title: entry.title,
      tag: entry.tag,
      content: entry.content,
      contentHtml: "",
      imageUrl: entry.imageUrl,
      date: entry.date,
      section: entry.section,
      files: entry.files,
    }));
}
