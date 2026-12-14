"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useRef, useState, type PointerEvent } from "react";
import { sections } from "./sections";
import styles from "./Dock.module.css";

type Gesture = {
  id: number;
  x: number;
  y: number;
  bounds: DOMRect;
  sliding: boolean;
};

const threshold = 8;

// The lens center follows the pointer, bounded by the two outer slot centers.
function position(x: number, bounds: DOMRect) {
  const slot = ((x - bounds.left) / bounds.width) * sections.length - 0.5;
  return Math.max(0, Math.min(slot, sections.length - 1));
}

export default function PreviewDock() {
  const pathname = usePathname();
  const router = useRouter();
  const gesture = useRef<Gesture | null>(null);
  const ignoreClick = useRef(false);
  const [drag, setDrag] = useState<number | null>(null);

  const active = Math.max(
    0,
    sections.findIndex(({ href }, index) =>
      pathname === href || (index > 0 && pathname.startsWith(href + "/"))
    ),
  );
  const selected = Math.round(drag ?? active);

  function cancel() {
    if (!gesture.current) return;
    gesture.current = null;
    ignoreClick.current = true;
    setDrag(null);
  }

  function begin(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return cancel();
    ignoreClick.current = false;
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const link = (event.target as Element).closest("a");
    if (!link) return;

    // Capture on the anchor so a tap still produces a normal link click.
    link.setPointerCapture(event.pointerId);
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      bounds: event.currentTarget.getBoundingClientRect(),
      sliding: false,
    };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || event.pointerId !== start.id) return;
    if (!start.sliding) {
      const dx = Math.abs(event.clientX - start.x);
      const dy = Math.abs(event.clientY - start.y);
      if (Math.max(dx, dy) < threshold) return;
      if (dy >= dx) return cancel();
      start.sliding = true;
      ignoreClick.current = true;
    }
    setDrag(position(event.clientX, start.bounds));
  }

  function finish(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || event.pointerId !== start.id) return;
    const { left, right, top, bottom } = start.bounds;
    const { clientX: x, clientY: y } = event;
    if (x < left || x > right || y < top || y > bottom) return cancel();
    gesture.current = null;
    if (!start.sliding) return;

    const destination = sections[Math.round(position(x, start.bounds))].href;
    startTransition(() => {
      setDrag(null);
      if (pathname !== destination) router.push(destination);
    });
  }

  return (
    <nav
      aria-label="Portfolio sections"
      className={styles.dock}
      data-sliding={drag !== null}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onClickCapture={(event) => {
        // A captured drag can be followed by a click on the starting anchor.
        // Keyboard and assistive-technology clicks have zero detail.
        if (ignoreClick.current && event.detail !== 0) event.preventDefault();
        ignoreClick.current = false;
      }}
    >
      <span
        aria-hidden="true"
        className={styles.lens}
        style={{ transform: `translateX(${(drag ?? active) * 100}%)` }}
      />
      {sections.map(({ href, label, icon: Icon }, index) => (
        <Link
          key={href}
          href={href}
          onNavigate={(event) => {
            if (pathname !== href) return;
            event.preventDefault();
            window.scrollTo(0, 0);
          }}
          className={styles.link}
          data-selected={index === selected}
          aria-current={index === active ? "page" : undefined}
          aria-label={label}
          tabIndex={0}
          draggable={false}
        >
          <Icon aria-hidden="true" size={23} strokeWidth={index === selected ? 2 : 1.6} />
        </Link>
      ))}
    </nav>
  );
}
