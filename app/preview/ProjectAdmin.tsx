"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut, type Auth, type User } from "firebase/auth";
import { attachLibraryFiles, firebaseConfig } from "../blog-data";
import FileField from "./FileField";
import { publishProject, type PortfolioProject } from "./project-data";
import { explainSaveError, uploadOwnerFiles } from "./upload-file";
import styles from "./ProjectAdmin.module.css";

const emptyProject = {
  title: "",
  summary: "",
  link: "",
};

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function isUrlOrPath(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function ProjectAdmin({
  onPublished,
}: {
  onPublished: (project: PortfolioProject) => void;
}) {
  const formId = useId();
  const [auth, setAuth] = useState<Auth | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loginStatus, setLoginStatus] = useState("");
  const [loginFailed, setLoginFailed] = useState(false);
  const [project, setProject] = useState(emptyProject);
  const [files, setFiles] = useState<File[]>([]);
  const [publishStatus, setPublishStatus] = useState("");
  const [publishFailed, setPublishFailed] = useState(false);
  const [busy, setBusy] = useState<"publish" | "logout" | null>(null);

  useEffect(() => {
    let unsubscribe = () => {};

    try {
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const appAuth = getAuth(app);
      setAuth(appAuth);
      unsubscribe = onAuthStateChanged(
        appAuth,
        (nextUser) => {
          setUser(nextUser);
        },
        () => {
          setUser(null);
        },
      );
    } catch {
      setAuth(null);
      setUser(null);
    }

    return () => unsubscribe();
  }, []);

  async function handleLogout() {
    if (!auth) {
      setLoginFailed(true);
      setLoginStatus("Firebase auth is unavailable.");
      return;
    }

    try {
      setBusy("logout");
      setLoginFailed(false);
      setLoginStatus("");
      await signOut(auth);
    } catch (error) {
      setLoginFailed(true);
      setLoginStatus(messageFrom(error, "Unable to log out."));
    } finally {
      setBusy(null);
    }
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = project.title.trim();
    const summary = project.summary.trim();
    const href = project.link.trim();

    if (!title || !summary) {
      setPublishFailed(true);
      setPublishStatus("Title and summary are required.");
      return;
    }

    if (href && !isUrlOrPath(href)) {
      setPublishFailed(true);
      setPublishStatus("Use a full URL or a path starting with /.");
      return;
    }

    if (!user) {
      setPublishFailed(true);
      setPublishStatus("Sign in before publishing.");
      return;
    }

    try {
      setBusy("publish");
      setPublishFailed(false);
      setPublishStatus("");
      const saved = await publishProject({ title, status: "", summary, tags: [], href, files: [] });
      setProject(emptyProject);
      setFiles([]);
      onPublished(saved);
      setPublishStatus("Project saved to Firebase.");

      if (files.length) {
        try {
          const stored = await uploadOwnerFiles(files, user.uid);
          const imageUrl = stored.find((file) => file.contentType.startsWith("image/"))?.url ?? "";
          await attachLibraryFiles(saved.id, stored, imageUrl);
          onPublished({ ...saved, files: stored });
          setPublishStatus("Project and files saved to Firebase.");
        } catch (error) {
          setPublishFailed(true);
          setPublishStatus(
            `Project saved to Firebase. The file was not stored. ${explainSaveError(error, "File storage is unavailable.")}`,
          );
        }
      }
    } catch (error) {
      setPublishFailed(true);
      setPublishStatus(explainSaveError(error, "Unable to publish project."));
    } finally {
      setBusy(null);
    }
  }

  const titleId = `${formId}-title`;
  const summaryId = `${formId}-summary`;
  const linkId = `${formId}-link`;

  if (!user) return null;

  return (
    <div className={styles.admin}>
        <form className={`${styles.form} ${styles.panel}`} onSubmit={(event) => void handlePublish(event)}>
          <h2 className={styles.heading}>Add a project</h2>
          <p className={styles.lead}>A short description and the site URL. Both are saved to Firebase.</p>
          <div className={styles.field}>
            <label htmlFor={titleId}>Title</label>
            <input
              className={styles.control}
              id={titleId}
              name="title"
              type="text"
              required
              value={project.title}
              onChange={(event) => setProject((draft) => ({ ...draft, title: event.target.value }))}
            />
          </div>
          <div className={`${styles.field} ${styles.summary}`}>
            <label htmlFor={summaryId}>Summary</label>
            <textarea
              className={`${styles.control} ${styles.area}`}
              id={summaryId}
              name="summary"
              required
              rows={4}
              value={project.summary}
              onChange={(event) => setProject((draft) => ({ ...draft, summary: event.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={linkId}>URL</label>
            <input
              className={styles.control}
              id={linkId}
              name="link"
              type="text"
              inputMode="url"
              placeholder="https://"
              value={project.link}
              onChange={(event) => setProject((draft) => ({ ...draft, link: event.target.value }))}
            />
          </div>
          <FileField id={`${formId}-files`} files={files} onChange={setFiles} />
          <div className={styles.actions}>
            <button className={styles.textButton} type="submit" disabled={busy === "publish"}>
              Publish project
            </button>
          </div>
          {publishStatus ? (
            <p
              className={publishFailed ? styles.error : styles.note}
              role={publishFailed ? "alert" : "status"}
            >
              {publishStatus}
            </p>
          ) : null}
        </form>
        <button
          className={styles.textButton}
          type="button"
          onClick={() => void handleLogout()}
          disabled={busy === "logout"}
        >
          Log out
        </button>
        {loginStatus ? (
          <p className={loginFailed ? styles.error : styles.note} role={loginFailed ? "alert" : "status"}>
            {loginStatus}
          </p>
        ) : null}
    </div>
  );
}
