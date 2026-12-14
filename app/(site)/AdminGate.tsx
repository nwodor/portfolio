"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { firebaseConfig } from "../blog-data";
import { useAdminAuth } from "./useAdminAuth";
import styles from "./AdminGate.module.css";

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function AdminGate() {
  const { user } = useAdminAuth();
  const formId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && !user) emailRef.current?.focus();
  }, [open, user]);

  function toggle() {
    setError("");
    setOpen((value) => !value);
  }

  function close() {
    setError("");
    setOpen(false);
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextEmail = email.trim();
    if (!nextEmail || !password) {
      setError("Email and password are required.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      await signInWithEmailAndPassword(getAuth(app), nextEmail, password);
      setEmail("");
      setPassword("");
      setOpen(false);
    } catch (caught) {
      setError(messageFrom(caught, "Unable to sign in."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      setBusy(true);
      setError("");
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      await signOut(getAuth(app));
      setOpen(false);
    } catch (caught) {
      setError(messageFrom(caught, "Unable to log out."));
    } finally {
      setBusy(false);
    }
  }

  const emailId = `${formId}-email`;
  const passwordId = `${formId}-password`;

  return (
    <>
      <button className={styles.trigger} type="button" aria-label="Admin" aria-expanded={open} onClick={toggle} />
      {open ? (
        <div className={styles.panel}>
          {user ? (
            <>
              <p className={styles.note}>Signed in. Add, edit, or delete the items on this page.</p>
              <button className={styles.action} type="button" onClick={() => void handleSignOut()} disabled={busy}>
                Log out
              </button>
              {error ? (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              ) : null}
            </>
          ) : (
            <form className={styles.form} onSubmit={(event) => void handleSignIn(event)}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={emailId}>
                  Email
                </label>
                <input
                  ref={emailRef}
                  className={styles.input}
                  id={emailId}
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={passwordId}>
                  Password
                </label>
                <input
                  className={styles.input}
                  id={passwordId}
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <div className={styles.actions}>
                <button className={styles.action} type="submit" disabled={busy}>
                  Sign in
                </button>
                <button className={styles.action} type="button" onClick={close} disabled={busy}>
                  Cancel
                </button>
              </div>
              {error ? (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              ) : null}
            </form>
          )}
        </div>
      ) : null}
    </>
  );
}
