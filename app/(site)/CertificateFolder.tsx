"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { safeNavigationUrl } from "../safe-url";
import { useResolvedMediaUrl } from "./stored-file";
import styles from "./CertificateFolder.module.css";

const LiquidGlass = dynamic(() => import("liquid-glass-react"), { ssr: false });

export type CertificateFolderItem = {
  key: string;
  title: string;
  detail?: string;
  pdfSrc?: string;
  imageSrc?: string;
  fileHref?: string;
  fileName?: string;
  linkHref?: string;
  onEdit?: () => void;
  onDelete?: () => void;
};

const enterEase = [0.2, 0, 0, 1] as const;
const exitEase = [0.3, 0, 1, 1] as const;

function finePointer() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export default function CertificateFolders({ items }: { items: CertificateFolderItem[] }) {
  const panelId = useId();
  const reduce = useReducedMotion();
  const [hotKey, setHotKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const [overLight, setOverLight] = useState(false);
  const activeKey = pinnedKey ?? hotKey;
  const activeItem = items.find((item) => item.key === activeKey) ?? null;
  const pdfSrc = useResolvedMediaUrl(activeItem?.pdfSrc);
  const imageSrc = useResolvedMediaUrl(activeItem?.imageSrc);
  const active = activeItem
    ? {
        ...activeItem,
        pdfSrc,
        imageSrc,
        fileHref: safeNavigationUrl(activeItem.fileHref) ?? undefined,
        linkHref: safeNavigationUrl(activeItem.linkHref) ?? undefined,
      }
    : null;

  useEffect(() => {
    const root = document.querySelector(".nwodor-preview");
    const sync = () => setOverLight(root?.getAttribute("data-theme") !== "dark");
    sync();
    if (!root) return;
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!activeKey) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setPinnedKey(null);
      setHotKey(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeKey]);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      window.dispatchEvent(new Event("resize"));
      if (now - start < 480) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [activeKey]);

  if (items.length === 0) return null;

  function keepHot(key: string) {
    setHotKey(key);
  }

  function dropHot(key: string) {
    setHotKey((current) => (current === key ? null : current));
  }

  return (
    <div className={styles.cluster}>
      <ul className={styles.grid}>
        {items.map((item) => {
          const open = activeKey === item.key;
          return (
            <li key={item.key}>
              <button
                type="button"
                className={styles.hit}
                aria-expanded={open}
                aria-controls={panelId}
                onMouseEnter={() => {
                  if (finePointer()) keepHot(item.key);
                }}
                onPointerEnter={(event) => {
                  if (event.pointerType === "touch" || !finePointer()) return;
                  keepHot(item.key);
                }}
                onPointerLeave={() => dropHot(item.key)}
                onMouseLeave={() => dropHot(item.key)}
                onFocus={() => keepHot(item.key)}
                onBlur={() => dropHot(item.key)}
                onClick={() =>
                  setPinnedKey((current) => (current === item.key ? null : item.key))
                }
              >
                <FolderArt title={item.title} open={open} reduce={Boolean(reduce)} />
                <span className={styles.label}>{item.title}</span>
                {item.detail ? <span className={styles.detail}>{item.detail}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <AnimatePresence>
        {active ? (
          <motion.section
            id={panelId}
            key={active.key}
            className={styles.panel}
            aria-label={active.title}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 8 }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 0.38, ease: enterEase }
            }
          >
            <div className={styles.glassAnchor}>
            <LiquidGlass
              cornerRadius={22}
              padding="12px"
              elasticity={0}
              blurAmount={0.08}
              saturation={140}
              displacementScale={48}
              aberrationIntensity={1.5}
              overLight={overLight}
              mode="standard"
              style={{ position: "absolute" }}
            >
              <div className={styles.panelBody}>
                <div className={styles.panelBar}>
                  <h2 className={styles.panelTitle}>{active.title}</h2>
                  <button
                    type="button"
                    className={styles.close}
                    onClick={() => {
                      setPinnedKey(null);
                      setHotKey(null);
                    }}
                  >
                    Close
                  </button>
                </div>
                {active.pdfSrc ? (
                  <iframe className={styles.frame} src={active.pdfSrc} title={active.title} />
                ) : active.imageSrc ? (
                  // Folder images include SVG, which next/image does not render.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.picture} src={active.imageSrc} alt={active.title} />
                ) : active.fileHref ? (
                  <a className={styles.fileLink} href={active.fileHref}>
                    {active.fileName ?? active.title}
                  </a>
                ) : (
                  <p className={styles.missing}>No file saved for this certificate yet.</p>
                )}
                {active.linkHref ? (
                  <a className={styles.fileLink} href={active.linkHref} target="_blank" rel="noopener noreferrer">
                    {active.linkHref}
                  </a>
                ) : null}
                {active.onEdit || active.onDelete ? (
                  <div className={styles.owner}>
                    {active.onEdit ? (
                      <button className={styles.close} type="button" onClick={active.onEdit}>
                        Edit
                      </button>
                    ) : null}
                    {active.onDelete ? (
                      <button className={styles.close} type="button" onClick={active.onDelete}>
                        Delete
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </LiquidGlass>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FolderArt({ title, open, reduce }: { title: string; open: boolean; reduce: boolean }) {
  const frontId = useId().replace(/:/g, "");

  return (
    <span className={styles.stage} aria-hidden="true">
      <svg className={styles.back} viewBox="0 0 80 64" aria-hidden="true">
        <path
          fill="#4A97E0"
          d="M4 22c0-5 4-8 9-8h16l6-8h8c4 0 7 3 7 7v5h26c5 0 8 4 8 9v28c0 5-4 9-9 9H13c-5 0-9-4-9-9V22z"
        />
        <rect x="10" y="20" width="60" height="3" fill="#2E6FB8" />
      </svg>
      <motion.span
        className={styles.paper}
        animate={
          reduce || !open ? { y: 0, rotate: 0, scale: 1 } : { y: -18, rotate: -7, scale: 1 }
        }
        transition={{
          duration: reduce ? 0 : open ? 0.22 : 0.2,
          ease: open ? enterEase : exitEase,
        }}
      >
        <span className={styles.paperRule} />
        <span className={styles.paperRule} />
        <span className={styles.paperRule} />
        <span className={styles.paperName}>{title}</span>
      </motion.span>
      <svg className={styles.front} viewBox="0 0 80 64" aria-hidden="true">
        <defs>
          <linearGradient id={frontId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8ECAF8" />
            <stop offset="100%" stopColor="#4F9FEA" />
          </linearGradient>
        </defs>
        <path fill={`url(#${frontId})`} d="M4 26h72v26c0 5-4 9-9 9H13c-5 0-9-4-9-9V26z" />
        <path d="M10 27.2h60" fill="none" stroke="#F7FCFF" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    </span>
  );
}
