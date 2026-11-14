"use client";

import { useEffect } from "react";

/** Depois da animação, lembra na sessão que a tela já rodou e tira o overlay do caminho. */
export function PreloaderEnd() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("pre-run")) return;
    const id = window.setTimeout(() => {
      try {
        sessionStorage.setItem("nx-pre", "1");
      } catch {
        // navegação privada: sem problema, só roda de novo na próxima visita
      }
      root.classList.add("pre-done");
    }, 1900);
    return () => window.clearTimeout(id);
  }, []);
  return null;
}
