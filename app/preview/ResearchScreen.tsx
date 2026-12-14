"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { attachLibraryFiles, type StoredFile } from "../blog-data";
import styles from "./Content.module.css";
import FileField from "./FileField";
import research from "./Research.module.css";
import {
  deleteResearch,
  loadResearch,
  publishResearch,
  updateResearch,
  type ResearchDraft,
  type ResearchItem,
} from "./research-data";
import { safeMediaUrl, safeNavigationUrl } from "../safe-url";
import { explainSaveError, uploadOwnerFiles } from "./upload-file";
import { useAdminAuth } from "./useAdminAuth";

const kindLabels: Record<ResearchItem["kind"], string> = {
  article: "Article",
  update: "Update",
  "3d": "3D model",
};

const emptyDraft: ResearchDraft = {
  title: "",
  summary: "",
  kind: "article",
  href: "",
  files: [],
};

function isKind(value: string): value is ResearchItem["kind"] {
  return value === "article" || value === "update" || value === "3d";
}

const pictureExtensions = [".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif"];

function isPicture(file: { name: string; contentType: string }) {
  if (file.contentType.toLowerCase().startsWith("image/")) return true;
  const name = file.name.toLowerCase();
  return pictureExtensions.some((extension) => name.endsWith(extension));
}


export default function ResearchScreen() {
  const { user } = useAdminAuth();
  const formId = useId();
  const [items, setItems] = useState<ResearchItem[]>([]);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [keptFiles, setKeptFiles] = useState<StoredFile[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let ignore = false;

    void loadResearch().then((next) => {
      if (ignore) return;
      setItems(next);
      setReady(true);
    });

    return () => {
      ignore = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    const selected = files;
    const uid = user.uid;
    setBusy(true);
    setFailed(false);
    setStatus("Publishing...");

    try {
      const previous = keptFiles;
      const payload = {
        title: draft.title,
        summary: draft.summary,
        kind: draft.kind,
        href: draft.href,
        files: editingId ? previous : [],
      };
      let saved: ResearchItem;
      try {
        saved = editingId ? await updateResearch(editingId, payload) : await publishResearch(payload);
      } catch (error) {
        setFailed(true);
        setStatus(explainSaveError(error, "Unable to publish research."));
        return;
      }

      setDraft(emptyDraft);
      setEditingId(null);
      setKeptFiles([]);
      setFiles([]);
      try {
        setItems(await loadResearch());
        setReady(true);
      } catch {
        // The text entry is already in Firebase.
      }

      if (selected.length === 0) {
        setStatus(editingId ? "Research updated." : "Saved to Firebase.");
        return;
      }

      try {
        setStatus("Uploading files...");
        const stored = await uploadOwnerFiles(selected, uid);
        const nextFiles = [...previous, ...stored];
        const imageUrl = nextFiles.find((file) => isPicture(file))?.url ?? "";
        if (editingId) {
          await updateResearch(saved.id, { ...payload, files: nextFiles });
        } else {
          await attachLibraryFiles(saved.id, nextFiles, imageUrl);
        }
      } catch (error) {
        setFailed(true);
        setStatus(
          `Research saved to Firebase. The file was not stored. ${explainSaveError(error, "File storage is unavailable.")}`,
        );
        return;
      }

      try {
        setItems(await loadResearch());
        setReady(true);
      } catch {
        // Files are already attached to the saved entry.
      }
      setStatus(editingId ? "Research and files updated." : "Saved to Firebase.");
    } finally {
      setBusy(false);
    }
  }

  const titleId = `${formId}-title`;
  const summaryId = `${formId}-summary`;
  const kindId = `${formId}-kind`;
  const linkId = `${formId}-link`;

  return (
    <article className={styles.gallery}>
      <h1>Research</h1>
      {user ? (
        <form className={research.form} onSubmit={(event) => void handleSubmit(event)}>
          <h2 className={research.formTitle}>{editingId ? "Edit research" : "Add research"}</h2>
          <p className={research.lead}>
            {editingId
              ? "Update this entry. Changes are saved to Firebase."
              : "An article, update, or 3D model on this page. The title and summary are saved to Firebase."}
          </p>
          <div className={research.field}>
            <label htmlFor={titleId}>Title</label>
            <input
              className={research.control}
              id={titleId}
              name="title"
              type="text"
              required
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
            />
          </div>
          <div className={`${research.field} ${research.summaryField}`}>
            <label htmlFor={summaryId}>Summary</label>
            <textarea
              className={`${research.control} ${research.area}`}
              id={summaryId}
              name="summary"
              required
              rows={4}
              value={draft.summary}
              onChange={(event) => setDraft((current) => ({ ...current, summary: event.target.value }))}
            />
          </div>
          <div className={research.field}>
            <label htmlFor={kindId}>Kind</label>
            <select
              className={research.control}
              id={kindId}
              name="kind"
              value={draft.kind}
              onChange={(event) => {
                const kind = event.target.value;
                if (!isKind(kind)) return;
                setDraft((current) => ({ ...current, kind }));
              }}
            >
              <option value="article">Article</option>
              <option value="update">Update</option>
              <option value="3d">3D model</option>
            </select>
          </div>
          <div className={research.field}>
            <label htmlFor={linkId}>Link</label>
            <input
              className={research.control}
              id={linkId}
              name="link"
              type="text"
              inputMode="url"
              placeholder="https://"
              value={draft.href}
              onChange={(event) => setDraft((current) => ({ ...current, href: event.target.value }))}
            />
          </div>
          <FileField
            id={`${formId}-files`}
            files={files}
            stored={keptFiles}
            onChange={setFiles}
            onRemoveStored={(url) => setKeptFiles((current) => current.filter((file) => file.url !== url))}
          />
          <p className={research.note}>SVG and images, including renders of 3D models.</p>
          <div className={research.actions}>
            <button className={research.textButton} type="submit" disabled={busy}>
              {editingId ? "Save changes" : "Publish research"}
            </button>
            {editingId ? (
              <button
                className={research.textButton}
                type="button"
                disabled={busy}
                onClick={() => {
                  setDraft(emptyDraft);
                  setEditingId(null);
                  setKeptFiles([]);
                  setFiles([]);
                  setStatus("");
                }}
              >
                Cancel
              </button>
            ) : null}
          </div>
          {status ? (
            <p className={failed ? research.error : research.note} role={failed ? "alert" : "status"}>
              {status}
            </p>
          ) : null}
        </form>
      ) : null}
      {ready && items.length === 0 ? <p className={research.empty}>No research published yet.</p> : null}
      {items.length > 0 ? (
        <ul className={research.list}>
          {items.map((item) => {
            const href = safeNavigationUrl(item.href) ?? "";
            const pictures = item.files.filter(isPicture);
            const attachments = item.files.filter((file) => !isPicture(file));
            return (
              <li key={item.id} className={research.item}>
                <header className={research.heading}>
                  <h2 className={research.title}>{item.title}</h2>
                  <p className={research.kind}>{kindLabels[item.kind]}</p>
                </header>
                <p className={research.summary}>{item.summary}</p>
                {href ? (
                  <a className={research.link} href={href} target="_blank" rel="noopener noreferrer">
                    {href}
                  </a>
                ) : null}
                {pictures.length > 0 ? (
                  <ul className={research.pictures}>
                    {pictures.map((file) => {
                      const fileUrl = safeMediaUrl(file.url);
                      if (!fileUrl) return null;
                      return (
                        <li key={fileUrl}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- SVG files do not render through next/image */}
                          <img className={research.picture} src={fileUrl} alt={file.name} />
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {attachments.length > 0 ? (
                  <ul className={research.summary}>
                    {attachments.map((file) => {
                      const fileUrl = safeMediaUrl(file.url);
                      if (!fileUrl) return null;
                      return (
                        <li key={fileUrl}>
                          <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                            {file.name}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {user ? (
                  <div className={research.owner}>
                    <button
                      className={research.textButton}
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setDraft({
                          title: item.title,
                          summary: item.summary,
                          kind: item.kind,
                          href: item.href,
                          files: item.files,
                        });
                        setKeptFiles(item.files);
                        setFiles([]);
                        setStatus("");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className={research.textButton}
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Delete “${item.title}”? This removes it from the site.`)) return;
                        void deleteResearch(item.id)
                          .then(() => {
                            setItems((current) => current.filter((entry) => entry.id !== item.id));
                            setEditingId((current) => (current === item.id ? null : current));
                          })
                          .catch(() => {
                            setFailed(true);
                            setStatus("Unable to delete that research entry. Stay signed in and try again.");
                          });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </article>
  );
}
