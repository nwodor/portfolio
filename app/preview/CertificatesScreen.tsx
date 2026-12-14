"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Award } from "lucide-react";
import { attachLibraryFiles } from "../blog-data";
import galleryStyles from "./Content.module.css";
import styles from "./Certificates.module.css";
import {
  loadCertificates,
  publishCertificate,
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

export default function CertificatesScreen() {
  const { user } = useAdminAuth();
  const formId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    void loadCertificates().then((items) => {
      if (!ignore) setCertificates(items);
    });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!openId) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) dialog.showModal();
  }, [openId]);

  useEffect(() => {
    if (!openId) return;
    if (!certificates.some((item) => item.id === openId)) setOpenId(null);
  }, [certificates, openId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    const selected = files;
    const uid = user.uid;

    try {
      setBusy(true);
      setFailed(false);
      setStatus("Publishing...");
      const saved = await publishCertificate({
        title: draft.title,
        issuer: draft.issuer,
        date: draft.date,
        href: draft.href,
        files: [],
      });
      setDraft(emptyDraft);
      setFiles([]);
      setCertificates(await loadCertificates());
      setStatus("Certificate saved to Firebase.");

      if (selected.length) {
        try {
          setStatus("Uploading files...");
          const stored = await uploadOwnerFiles(selected, uid);
          const imageUrl = stored.find(isCertificatePicture)?.url ?? "";
          await attachLibraryFiles(saved.id, stored, imageUrl);
          setCertificates(await loadCertificates());
          setStatus("Certificate and files saved to Firebase.");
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
  const dialogTitleId = `${formId}-dialog-title`;
  const openCertificate = certificates.find((item) => item.id === openId) ?? null;
  const pictures = openCertificate?.files.filter(isCertificatePicture) ?? [];

  return (
    <article className={galleryStyles.gallery}>
      <h1>Certificates</h1>
      {user ? (
        <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
          <h2 className={styles.formHeading}>Add a certificate</h2>
          <p className={styles.lead}>A certificate on this page. The title is saved to Firebase.</p>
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
          <FileField id={`${formId}-files`} files={files} onChange={setFiles} />
          <div className={styles.actions}>
            <button className={styles.submit} type="submit" disabled={busy}>
              Publish certificate
            </button>
          </div>
          {status ? (
            <p className={failed ? styles.error : styles.note} role={failed ? "alert" : "status"}>
              {status}
            </p>
          ) : null}
        </form>
      ) : null}
      {certificates.length === 0 ? (
        <p className={styles.empty}>No certificates yet.</p>
      ) : (
        <ul className={styles.grid}>
          {certificates.map((item) => {
            const href = item.href.trim();
            return (
              <li key={item.id} className={styles.tile}>
                <button
                  type="button"
                  className={styles.view}
                  aria-label={`View ${item.title}`}
                  onClick={() => setOpenId(item.id)}
                >
                  <Award aria-hidden="true" size={22} strokeWidth={1.5} />
                </button>
                <h2 className={styles.tileTitle}>
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {item.title}
                    </a>
                  ) : (
                    item.title
                  )}
                </h2>
                <p className={styles.issuer}>{item.issuer}</p>
                {item.date ? <p className={styles.date}>{item.date}</p> : null}
              </li>
            );
          })}
        </ul>
      )}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={openCertificate ? dialogTitleId : undefined}
        onClose={() => setOpenId(null)}
      >
        <div className={styles.dialogBar}>
          <h2 id={dialogTitleId} className={styles.dialogTitle}>
            {openCertificate?.title ?? "Certificate"}
          </h2>
          <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()}>
            Close
          </button>
        </div>
        {openCertificate && pictures.length > 0 ? (
          <div className={styles.pictures}>
            {pictures.map((file, index) => (
              <img
                key={`${file.name}-${index}`}
                className={styles.picture}
                src={file.url}
                alt={pictures.length > 1 ? `${openCertificate.title} — ${file.name}` : openCertificate.title}
              />
            ))}
          </div>
        ) : openCertificate ? (
          <p className={styles.missing}>No picture saved for this certificate yet.</p>
        ) : null}
      </dialog>
    </article>
  );
}
