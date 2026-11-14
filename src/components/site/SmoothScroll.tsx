"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { setLenis } from "@/lib/lenis";

/** Rolagem suave (Lenis) só no site público e só com mouse. Desligada com movimento reduzido e em telas de toque. */
export function SmoothScroll() {
  useEffect(() => {
    // movimento reduzido ou tela de toque: rolagem nativa (suaviza sozinha, sem rodar um loop a cada quadro)
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;

    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: false });
    setLenis(lenis);

    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // menu do celular aberto = rolagem parada
    const root = document.documentElement;
    const syncMenu = () => (root.hasAttribute("data-menu-open") ? lenis.stop() : lenis.start());
    const mo = new MutationObserver(syncMenu);
    mo.observe(root, { attributes: true, attributeFilter: ["data-menu-open"] });

    // links de âncora da própria página (#servicos, /#pacotes) rolam suavemente, descontando o header de 72px
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const alvo = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!alvo) return;
      e.preventDefault();
      lenis.scrollTo(alvo, { offset: -72, duration: 1.3, force: true });
      history.pushState(null, "", url.hash);
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      mo.disconnect();
      cancelAnimationFrame(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
