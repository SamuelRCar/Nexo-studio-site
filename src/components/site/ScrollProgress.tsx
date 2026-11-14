"use client";

import { m, useReducedMotion, useScroll, useSpring } from "motion/react";

/** Barra fina de progresso de leitura no topo da página. */
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 32, mass: 0.4 });
  if (reduce) return null;
  return (
    <m.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-cobalt"
      style={{ scaleX }}
    />
  );
}
