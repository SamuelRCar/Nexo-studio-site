"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#/+*";

/** Texto que se "embaralha" até formar o novo valor sempre que `text` muda (não na primeira vez). */
export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = useState(text);
  const primeira = useRef(true);

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    const inicio = performance.now();
    const duracao = 640;
    let raf = 0;
    const tick = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / duracao);
      const fixos = Math.floor(t * text.length);
      setShown(
        text
          .split("")
          .map((c, i) => (c === " " || i < fixos ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(""),
      );
      if (t < 1) raf = requestAnimationFrame(tick);
      else setShown(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text]);

  return (
    <>
      <span className={className} aria-hidden="true">
        {shown}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
