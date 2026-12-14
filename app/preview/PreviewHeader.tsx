"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Meteor from "./Meteor";
import styles from "./Header.module.css";

type HeaderProps = {
  dark: boolean;
  onToggle: () => void;
};

export default function PreviewHeader({ dark, onToggle }: HeaderProps) {
  const [skipEntrance, setSkipEntrance] = useState(false);

  return (
    <header className={styles.header}>
      <Link
        className={styles.home}
        href="/preview"
        aria-label="NWODOR home"
        tabIndex={0}
        onNavigate={(event) => {
          if (window.location.pathname !== "/preview") return;
          event.preventDefault();
          window.scrollTo(0, 0);
        }}
      >
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet="/preview/NWODOR-still.svg" />
          <Image
            className={styles.wordmark}
            src="/preview/NWODOR.svg"
            alt="NWODOR"
            width={328}
            height={96}
            loading="eager"
            unoptimized
          />
        </picture>
      </Link>
      {!skipEntrance && <Meteor />}
      <span className={styles.line} aria-hidden="true" />
      <button
        type="button"
        className={styles.theme}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        onFocus={() => setSkipEntrance(true)}
        onClick={() => {
          setSkipEntrance(true);
          onToggle();
        }}
      >
        <svg viewBox="-12 -12 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
          {dark ? (
            <>
              <circle r="4.6" />
              <path
                d="M0 -7V-10 M0 7V10 M7 0H10 M-7 0H-10 M5 5L7 7 M-5 -5L-7 -7 M-5 5L-7 7 M5 -5L7 -7"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path d="M-3.1 -7.4A8 8 0 1 0 6.6 4.5A7.6 7.6 0 0 1 -3.1 -7.4Z" />
              <path d="M5.2 -8Q5.5 -5.9 7.1 -5.5Q5.5 -5.1 5.2 -3Q4.9 -5.1 3.3 -5.5Q4.9 -5.9 5.2 -8Z" />
            </>
          )}
        </svg>
      </button>
    </header>
  );
}
