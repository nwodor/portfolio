"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { attachLibraryFiles, type StoredFile } from "../blog-data";
import CertificateFolders, { type CertificateFolderItem } from "./CertificateFolder";
import type { FolderCertificate } from "./certificate-files";
import galleryStyles from "./Content.module.css";
import styles from "./Certificates.module.css";
import {
  deleteCertificate,
  loadCertificates,
  publishCertificate,
  updateCertificate,
  type CertificateDraft,
  type CertificateItem,
} from "./certificate-data";
import FileField from "./FileField";
import { explainSaveError, uploadOwnerFiles } from "./upload-file";
import { useAdminAuth } from "./useAdminAuth";

const emptyDraft: CertificateDraft = {
  title: "",
  issuer: "",
  date: "",
  href: "",
  files: [],
};

const pictureExtensions = [".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif"];

function isCertificatePicture(file: CertificateItem["files"][number]) {
  const name = file.name.toLowerCase();
  return (
    file.contentType.startsWith("image/") ||
    pictureExtensions.some((extension) => name.endsWith(extension))
  );
}

export default function CertificatesScreen({
  folderCertificates,
}: {
  folderCertificates: FolderCertificate[];
}) {
  const { user } = useAdminAuth();
  const formId = useId();
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [keptFiles, setKeptFiles] = useState<StoredFile[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let ignore = false;

    void loadCertificates().then((items) => {
      if (!ignore) setCertificates(items);
    });

    return () => {
      ignore = true;
    };
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    const selected = files;
    const uid = user.uid;
    const previous = keptFiles;
    const payload = {
      title: draft.title,
      issuer: draft.issuer,
      date: draft.date,
      href: draft.href,
      files: editingId ? previous : [],
    };

    try {
      setBusy(true);
      setFailed(false);
      setStatus("Publishing...");
      const saved = editingId
        ? await updateCertificate(editingId, payload)
        : await publishCertificate(payload);
      setDraft(emptyDraft);
      setEditingId(null);
      setKeptFiles([]);
      setFiles([]);
      setCertificates(await loadCertificates());
      setStatus(editingId ? "Certificate updated." : "Certificate saved to Firebase.");

      if (selected.length) {
        try {
          setStatus("Uploading files...");
          const stored = await uploadOwnerFiles(selected, uid, "private");
          const nextFiles = [...previous, ...stored];
          const imageUrl = nextFiles.find(isCertificatePicture)?.url ?? "";
          if (editingId) {
            await updateCertificate(saved.id, { ...payload, files: nextFiles });
          } else {
            await attachLibraryFiles(saved.id, nextFiles, imageUrl);
          }
          setCertificates(await loadCertificates());
          setStatus(editingId ? "Certificate and files updated." : "Certificate and files saved to Firebase.");
        } catch (error) {
          setFailed(true);
          setStatus(
            `Certificate saved to Firebase. The file was not stored. ${explainSaveError(error, "File storage is unavailable.")}`,
          );
        }
      }
    } catch (error) {
      setFailed(true);
      setStatus(explainSaveError(error, "Unable to save the certificate."));
    } finally {
      setBusy(false);
    }
  }

  const titleId = `${formId}-title`;
  const issuerId = `${formId}-issuer`;
  const dateId = `${formId}-date`;
  const linkId = `${formId}-link`;
  const folderItems: CertificateFolderItem[] = [
    ...folderCertificates.map((item) => ({
      key: `folder:${item.name}`,
      title: item.title,
      pdfSrc: item.kind === "pdf" ? item.href : undefined,
      imageSrc: item.kind === "image" ? item.href : undefined,
      fileHref: item.kind === "file" ? item.href : undefined,
      fileName: item.name,
    })),
    ...certificates.map((item) => {
      const picture = item.files.find(isCertificatePicture);
      const pdf = item.files.find(
        (file) => file.contentType === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"),
      );
      const detail = [item.issuer, item.date].filter(Boolean).join(" · ");
      return {
        key: `saved:${item.id}`,
        title: item.title,
        detail,
        pdfSrc: pdf?.url,
        imageSrc: picture?.url,
        linkHref: item.href.trim() || undefined,
        onEdit: user
          ? () => {
              setEditingId(item.id);
              setDraft({
                title: item.title,
                issuer: item.issuer,
                date: item.date,
                href: item.href,
                files: item.files,
              });
              setKeptFiles(item.files);
              setFiles([]);
              setStatus("");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          : undefined,
        onDelete: user
          ? () => {
              if (!window.confirm(`Delete “${item.title}”? This removes it from the site.`)) return;
              void deleteCertificate(item.id)
                .then(async () => {
                  setCertificates(await loadCertificates());
                  setEditingId((current) => (current === item.id ? null : current));
                })
                .catch(() => {
                  setFailed(true);
                  setStatus("Unable to delete that certificate. Stay signed in and try again.");
                });
            }
          : undefined,
      };
    }),
  ];

  return (
    <article className={galleryStyles.gallery}>
      <h1>Certificates</h1>
      {user ? (
        <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
          <h2 className={styles.formHeading}>{editingId ? "Edit certificate" : "Add a certificate"}</h2>
          <p className={styles.lead}>
            {editingId
              ? "Update this certificate. Changes are saved to Firebase."
              : "A certificate on this page. The title is saved to Firebase."}
          </p>
          <div className={styles.field}>
            <label htmlFor={titleId}>Title</label>
            <input
              className={styles.control}
              id={titleId}
              name="title"
              type="text"
              required
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={issuerId}>Issuer</label>
            <input
              className={styles.control}
              id={issuerId}
              name="issuer"
              type="text"
              required
              value={draft.issuer}
              onChange={(event) => setDraft((current) => ({ ...current, issuer: event.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={dateId}>Date</label>
            <input
              className={styles.control}
              id={dateId}
              name="date"
              type="text"
              value={draft.date}
              onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={linkId}>Optional link</label>
            <input
              className={styles.control}
              id={linkId}
              name="href"
              type="text"
              inputMode="url"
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
          <div className={styles.actions}>
            <button className={styles.submit} type="submit" disabled={busy}>
              {editingId ? "Save changes" : "Publish certificate"}
            </button>
            {editingId ? (
              <button
                className={styles.submit}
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
            <p className={failed ? styles.error : styles.note} role={failed ? "alert" : "status"}>
              {status}
            </p>
          ) : null}
        </form>
      ) : null}
      {folderItems.length > 0 ? (
        <CertificateFolders items={folderItems} />
      ) : (
        <p className={styles.empty}>No certificates yet.</p>
      )}
    </article>
  );
}
