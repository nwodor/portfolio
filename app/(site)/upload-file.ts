import { getApps, initializeApp } from "firebase/app";
import { getBlob, getDownloadURL, getStorage, ref, uploadBytesResumable } from "firebase/storage";
import { firebaseConfig, type StoredFile } from "../blog-data";

export type UploadAccess = "blog" | "private";

function app() {
  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
}

function safeName(name: string) {
  const cleaned = name.replace(/[^\w.\- ]+/g, "_").trim();
  return (cleaned || "file").slice(0, 120);
}

export function explainSaveError(error: unknown, fallback: string) {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code: unknown }).code)
      : "";

  if (code.includes("permission-denied")) {
    return "Firebase refused the save. Sign in with the owner account and try again.";
  }

  if (code.startsWith("storage/")) {
    return "Cloud Storage is not available on this Firebase project. The text can still be saved. Files need the Blaze plan and a storage bucket.";
  }

  return error instanceof Error && error.message ? error.message : fallback;
}

export async function uploadOwnerFiles(
  files: File[],
  uid: string,
  access: UploadAccess,
): Promise<StoredFile[]> {
  const storage = getStorage(app());
  const stored: StoredFile[] = [];
  const folder = access === "blog" ? "blog" : "private";

  for (const file of files) {
    const objectPath = `library/${uid}/${folder}/${Date.now()}-${safeName(file.name)}`;
    const storageRef = ref(storage, objectPath);
    const contentType = file.type || "application/octet-stream";

    await new Promise<void>((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file, { contentType });
      task.on("state_changed", () => undefined, reject, () => resolve());
    });

    stored.push({
      name: file.name,
      url: access === "blog" ? await getDownloadURL(storageRef) : `storage:${objectPath}`,
      contentType,
      size: file.size,
    });
  }

  return stored;
}

export async function readPrivateFile(objectPath: string) {
  const blob = await getBlob(ref(getStorage(app()), objectPath));
  return URL.createObjectURL(blob);
}
