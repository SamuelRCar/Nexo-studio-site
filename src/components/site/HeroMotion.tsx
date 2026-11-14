"use client";

import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";

/** Move o conteúdo para cima mais devagar ou mais rápido que a página, enquanto o hero sai da tela. */
export function Parallax({
  children,
  distance,
  className,
}: {
  children: React.ReactNode;
  /** px de deslocamento ao rolar 700px (negativo = sobe). */
  distance: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, reduce ? 0 : distance]);
  return (
    <m.div className={className} style={{ y }}>
      {children}
    </m.div>
  );
}

/** Puxa o elemento levemente na direção do mouse (só com mouse, nunca em toque). */
export function Magnetic({ children, forca = 0.22 }: { children: React.ReactNode; forca?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  const mover = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * forca;
    const y = (e.clientY - (r.top + r.height / 2)) * forca;
    el.style.transition = "transform 120ms linear";
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };
  const soltar = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "";
  };

  return (
    <span ref={ref} onPointerMove={mover} onPointerLeave={soltar} className="-m-3 inline-block p-3">
      {children}
    </span>
  );
}
