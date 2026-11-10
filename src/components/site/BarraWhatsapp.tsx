"use client";

import { useEffect, useState } from "react";
import { whatsappLink } from "@/lib/site";

/** Barra fixa no celular. Só aparece quando o hero (que já tem o botão) sai da tela. */
export function BarraWhatsapp() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0 });
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm transition-transform duration-300 ease-out md:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
      aria-hidden={!show}
    >
      <a
        href={whatsappLink()}
        target="_blank"
        rel="noopener"
        tabIndex={show ? 0 : -1}
        className="btn btn-primary w-full"
      >
        Chamar no WhatsApp
      </a>
    </div>
  );
}
