"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { attachLibraryFiles, replaceLibraryEntry, saveLibraryEntry, type Post, type StoredFile } from "../blog-data";
import FileField from "./FileField";
import styles from "./ProjectAdmin.module.css";
import { explainSaveError, uploadOwnerFiles } from "./upload-file";
import { useAdminAuth } from "./useAdminAuth";

export default function BlogComposer({
  editing,
  onCancelEdit,
  onPublished,
}: {
  editing?: Post | null;
  onCancelEdit?: () => void;
  onPublished: () => void;
}) {
  const { user } = useAdminAuth();
  const formId = useId();
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("");
  const [content, setContent] = useState("");
  const [keptFiles, setKeptFiles] = useState<StoredFile[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    setTitle(editing.title);
    setTag(editing.tag === "Blog" ? "" : editing.tag);
    setContent(editing.content);
    setKeptFiles(editing.files ?? []);
    setFiles([]);
    setFailed(false);
    setStatus("");
  }, [editing]);

  if (!user) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTitle = title.trim();
    const nextContent = content.trim();
    if (!nextTitle || !nextContent) {
      setFailed(true);
      setStatus("Title and content are required.");
      return;
    }

    const uid = user?.uid;
    if (!uid) return;

    const selected = files;
    const previous = keptFiles;
    const entry = {
      section: "blog" as const,
      title: nextTitle,
      content: nextContent,
      tag: tag.trim() || "Blog",
      kind: "",
      href: "",
      status: "",
      tags: [] as string[],
      issuer: "",
      recordedDate: "",
      imageUrl: previous.find((file) => file.contentType.startsWith("image/"))?.url ?? "",
      files: previous,
    };

    try {
      setBusy(true);
      setFailed(false);
      setStatus("");
      const savedId = editing
        ? editing.id
        : (await saveLibraryEntry({ ...entry, files: [], imageUrl: "" })).id;
      if (editing) await replaceLibraryEntry(savedId, entry);
      setTitle("");
      setTag("");
      setContent("");
      setKeptFiles([]);
      setFiles([]);
      onCancelEdit?.();
      onPublished();
      setStatus(editing ? "Blog updated." : "Blog saved to Firebase.");

      if (selected.length) {
        try {
          const stored = await uploadOwnerFiles(selected, uid, "blog");
          const nextFiles = [...previous, ...stored];
          const imageUrl = nextFiles.find((file) => file.contentType.startsWith("image/"))?.url ?? "";
          if (editing) {
            await replaceLibraryEntry(savedId, { ...entry, files: nextFiles, imageUrl });
          } else {
            await attachLibraryFiles(savedId, nextFiles, imageUrl);
          }
          onPublished();
          setStatus(editing ? "Blog and files updated." : "Blog and files saved to Firebase.");
        } catch (error) {
          setFailed(true);
          setStatus(
            `Blog saved to Firebase. The file was not stored. ${explainSaveError(error, "File storage is unavailable.")}`,
          );
        }
      }
    } catch (error) {
      setFailed(true);
      setStatus(explainSaveError(error, "Unable to publish the blog."));
    } finally {
      setBusy(false);
    }
  }

  const titleId = `${formId}-title`;
  const tagId = `${formId}-tag`;
  const contentId = `${formId}-content`;

  return (
    <form className={`${styles.form} ${styles.panel}`} onSubmit={(event) => void handleSubmit(event)}>
      <h2 className={styles.heading}>{editing ? "Edit blog" : "Add a blog"}</h2>
      <p className={styles.lead}>
        {editing
          ? "Update this post. Changes are saved to Firebase."
          : "A post under Blogs. The title and article are saved to Firebase."}
      </p>
      <div className={styles.field}>
        <label htmlFor={titleId}>Title</label>
        <input
          className={styles.control}
          id={titleId}
          type="text"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={tagId}>Tag</label>
        <input
          className={styles.control}
          id={tagId}
          type="text"
          value={tag}
          onChange={(event) => setTag(event.target.value)}
        />
      </div>
      <div className={`${styles.field} ${styles.summary}`}>
        <label htmlFor={contentId}>Article</label>
        <textarea
          className={`${styles.control} ${styles.area}`}
          id={contentId}
          required
          rows={5}
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />
      </div>
      <FileField
        id={`${formId}-files`}
        files={files}
        stored={keptFiles}
        onChange={setFiles}
        onRemoveStored={(url) => setKeptFiles((current) => current.filter((file) => file.url !== url))}
      />
      <div className={styles.actions}>
        <button className={styles.textButton} type="submit" disabled={busy}>
          {editing ? "Save changes" : "Publish blog"}
        </button>
        {editing ? (
          <button
            className={styles.textButton}
            type="button"
            disabled={busy}
            onClick={() => {
              setTitle("");
              setTag("");
              setContent("");
              setKeptFiles([]);
              setFiles([]);
              setStatus("");
              onCancelEdit?.();
            }}
          >
            Cancel
          </button>
        ) : null}
      </div>
      {status ? (
        <p className={failed ? styles.error : styles.note} role={failed ? "alert" : "status"}>
          {status}
        </p>
      ) : null}
    </form>
  );
}
