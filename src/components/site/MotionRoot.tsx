"use client";

import { LazyMotion, domAnimation } from "motion/react";

/** Carrega os recursos do Motion uma vez para todo o site público. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={domAnimation}>{children}</LazyMotion>;
}
