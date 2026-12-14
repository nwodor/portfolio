import { useEffect, useRef } from "react";
import styles from "./Header.module.css";

type Pen = CanvasRenderingContext2D;

// Each bounce loses height, forward travel and energy. Times are seconds.
const impacts = [
  { time: 1.05, offset: 0, height: 30, energy: 1 },
  { time: 1.75, offset: 0.53, height: 12.5, energy: 0.65 },
  { time: 2.23, offset: 0.81, height: 4.75, energy: 0.31 },
  { time: 2.54, offset: 0.931, height: 0, energy: 0.16 },
];

function ease(t: number, start: number, end: number) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

function dot(pen: Pen, x: number, y: number, radius: number) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 2 * Math.PI);
  pen.fill();
}

function rock(pen: Pen, radius: number, time: number, paper: string) {
  pen.save();
  pen.rotate(8.3 * time - 1.1 * time * time);
  pen.scale(radius, radius);
  pen.beginPath();
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13;
    const r = 1 + 0.09 * Math.cos(3 * a) + 0.05 * Math.sin(5 * a) + 0.04 * Math.cos(8 * a);
    pen.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  pen.closePath();
  pen.fill();
  pen.clip();
  pen.save();
  pen.fillStyle = paper;
  pen.globalAlpha *= 0.82;
  dot(pen, -0.09, -0.12, 0.88);
  pen.restore();
  dot(pen, -0.38, -0.28, 0.17);
  dot(pen, 0.41, -0.23, 0.08);
  dot(pen, 0.13, 0.46, 0.13);
  pen.restore();
}

function paint(pen: Pen, css: CSSStyleDeclaration, width: number, baseline: number, time: number) {
  const lift = parseFloat(css.getPropertyValue("--icon-lift"));
  const radius = lift > 26 ? 9.2 : 8.4;
  const travel = Math.min(width * 0.32, 170, Math.max(width * 0.21, (width - 253) * 0.75));
  const origin = width - 14 - travel;
  const floor = baseline - radius - 0.75;

  function position(t: number) {
    if (t < impacts[0].time) {
      const u = t / impacts[0].time;
      return { x: origin - travel * 0.98 * (1 - u), y: floor - (1 - u) * (0.605 + 0.395 * u) * 253 };
    }
    for (let i = 0; i < impacts.length - 1; i++) {
      const from = impacts[i];
      const to = impacts[i + 1];
      if (t >= to.time) continue;
      const u = (t - from.time) / (to.time - from.time);
      return {
        x: origin + travel * (from.offset + u * (to.offset - from.offset)),
        y: floor - 4 * from.height * u * (1 - u),
      };
    }
    const settle = ease(t, 2.54, 3.02);
    return { x: origin + travel * (0.931 + settle * 0.069), y: floor + (baseline - lift - floor) * settle };
  }

  pen.clearRect(0, 0, width, baseline + 7);
  pen.fillStyle = css.color;
  pen.strokeStyle = css.getPropertyValue("--line");
  pen.lineWidth = 1;
  pen.beginPath();
  for (let x = 0; x <= width + 2; x += 2) {
    let y = baseline;
    for (const hit of impacts) {
      const age = time - hit.time;
      if (age < 0 || age > 0.53) continue;
      const distance = (x - origin - travel * hit.offset) / 19;
      y += hit.energy * 6.2 * Math.sin(age * Math.PI * 7.5) * Math.exp(-9 * age - distance ** 2);
    }
    pen.lineTo(x, y);
  }
  pen.stroke();

  // A fading trail follows the incoming curve, stopping at first contact.
  pen.strokeStyle = css.color;
  if (time < 1.23) {
    for (const lane of [-1, 0, 1]) {
      for (let i = 0; i < 16; i++) {
        const t = Math.min(time, 1.05) - 0.03 * i;
        const start = position(t);
        const end = position(t - 0.03);
        pen.globalAlpha = (1 - i / 16) * (1 - ease(time, 1.05, 1.23));
        pen.lineWidth = lane ? 0.6 : 1.3;
        pen.beginPath();
        pen.moveTo(start.x + lane * 3, start.y);
        pen.lineTo(end.x + lane * 3, end.y);
        pen.stroke();
      }
    }
  }

  for (const hit of impacts) {
    const age = time - hit.time;
    if (age < 0 || age > 0.6) continue;
    for (let i = 0; i < 14 * hit.energy; i++) {
      const u = age / (0.24 + (i % 5) * 0.09);
      if (u > 1) continue;
      const x = origin + hit.offset * travel + 36 * hit.energy * u * Math.sin(i * 5);
      const y = baseline - 4 * hit.energy * (5 + (i * 7) % 18) * u * (1 - u);
      pen.globalAlpha = 1 - u * u;
      dot(pen, x, y, 0.55 + (i % 3) * 0.23);
    }
  }

  const { x, y } = position(time);
  pen.globalAlpha = 1;
  if (time < 3.08) {
    pen.save();
    pen.translate(x, y);
    pen.globalAlpha = 1 - ease(time, 2.78, 3.08);
    rock(pen, radius, time, css.getPropertyValue("--paper"));
    pen.restore();
  }
  if (time > 2.96) {
    const glints = [[-13, -6, 3], [-5, -14, 2], [12, 4, 1.8]];
    glints.forEach(([dx, dy, size], i) => {
      const age = time - 2.96 - i * 0.08;
      const scale = size * ease(age, 0, 0.19) * (1 - ease(age, 0.19, 0.46));
      if (!scale) return;
      pen.save();
      pen.translate(x + dx, y + dy);
      pen.scale(scale, scale);
      pen.beginPath();
      pen.moveTo(0, -1);
      pen.quadraticCurveTo(0, 0, 0.8, 0);
      pen.quadraticCurveTo(0, 0, 0, 1);
      pen.quadraticCurveTo(0, 0, -0.8, 0);
      pen.quadraticCurveTo(0, 0, 0, -1);
      pen.fill();
      pen.restore();
    });
  }
}

export default function Meteor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas || motion.matches) return;
    const pen = canvas.getContext("2d");
    if (!pen) return;

    const css = getComputedStyle(canvas);
    const start = performance.now();
    let frame = 0;
    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 3);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const finish = () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
      window.removeEventListener("resize", resize);
      delete canvas.dataset.phase;
      pen.clearRect(0, 0, width, height);
    };
    const draw = (now: number) => {
      const time = 0.33 + (now - start) / 1000;
      if (time > 3.62) return finish();
      if (time >= 2.78 && canvas.dataset.phase === "flight") canvas.dataset.phase = "settling";
      paint(pen, css, width, height - 6.5, time);
      frame = requestAnimationFrame(draw);
    };
    canvas.dataset.phase = "flight";
    motion.addEventListener("change", finish);
    window.addEventListener("resize", resize);
    resize();
    draw(start);
    return finish;
  }, []);

  return <canvas ref={ref} className={styles.meteor} aria-hidden="true" />;
}
