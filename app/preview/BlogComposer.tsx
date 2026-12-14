"use client";

import { useId, useState, type FormEvent } from "react";
import { attachLibraryFiles, saveLibraryEntry } from "../blog-data";
import FileField from "./FileField";
import styles from "./ProjectAdmin.module.css";
import { explainSaveError, uploadOwnerFiles } from "./upload-file";
import { useAdminAuth } from "./useAdminAuth";

export default function BlogComposer({ onPublished }: { onPublished: () => void }) {
  const { user } = useAdminAuth();
  const formId = useId();
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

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

    try {
      setBusy(true);
      setFailed(false);
      setStatus("");
      const saved = await saveLibraryEntry({
        section: "blog",
        title: nextTitle,
        content: nextContent,
        tag: tag.trim() || "Blog",
        kind: "",
        href: "",
        status: "",
        tags: [],
        issuer: "",
        recordedDate: "",
        imageUrl: "",
        files: [],
      });
      setTitle("");
      setTag("");
      setContent("");
      setFiles([]);
      onPublished();
      setStatus("Blog saved to Firebase.");

      if (selected.length) {
        try {
          const stored = await uploadOwnerFiles(selected, uid);
          const imageUrl = stored.find((file) => file.contentType.startsWith("image/"))?.url ?? "";
          await attachLibraryFiles(saved.id, stored, imageUrl);
          onPublished();
          setStatus("Blog and files saved to Firebase.");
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
      <h2 className={styles.heading}>Add a blog</h2>
      <p className={styles.lead}>A post under Blogs. The title and article are saved to Firebase.</p>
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
      <FileField id={`${formId}-files`} files={files} onChange={setFiles} />
      <div className={styles.actions}>
        <button className={styles.textButton} type="submit" disabled={busy}>
          Publish blog
        </button>
      </div>
      {status ? (
        <p className={failed ? styles.error : styles.note} role={failed ? "alert" : "status"}>
          {status}
        </p>
      ) : null}
    </form>
  );
}
