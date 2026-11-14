"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { whatsappLink } from "@/lib/site";

const links = [
  { href: "/#servicos", label: "Serviços", n: "01" },
  { href: "/#portfolio", label: "Projetos", n: "02" },
  { href: "/#pacotes", label: "Pacotes", n: "04" },
  { href: "/#perguntas", label: "Perguntas", n: "05" },
];

export function Nav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // trava a rolagem do site enquanto o menu está aberto (a SmoothScroll escuta este atributo)
    document.documentElement.toggleAttribute("data-menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.removeAttribute("data-menu-open");
      document.body.style.overflow = "";
    };
  }, [open]);

  // fecha se a tela crescer para o layout de desktop
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 bg-paper">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Pular para o conteúdo
        </a>
        <div className="wrap">
          <nav className="flex h-[72px] items-center justify-between border-b border-ink" aria-label="Principal">
            <Link href="/" aria-label="NEXO, página inicial" className="flex min-h-11 items-center" onClick={() => setOpen(false)}>
              <Logo size={30} />
            </Link>

            <ul className="hidden items-center gap-8 lg:flex">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="font-mono text-[14px] text-graphite">
                    <span className="text-stone">{l.n}</span>{" "}
                    <span className="link-draw">{l.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener"
              className="btn btn-primary ml-auto mr-2 hidden md:inline-flex lg:m-0"
            >
              Chamar no WhatsApp
            </a>

            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center lg:hidden"
              aria-expanded={open}
              aria-controls="menu-mobile"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="relative block h-3 w-6" aria-hidden="true">
                <span
                  className={`absolute left-0 top-0 h-0.5 w-6 bg-ink transition-transform duration-300 ease-out ${open ? "translate-y-[5px] rotate-45" : ""}`}
                />
                <span
                  className={`absolute bottom-0 left-0 h-0.5 w-6 bg-ink transition-transform duration-300 ease-out ${open ? "-translate-y-[5px] -rotate-45" : ""}`}
                />
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Fora do <header>: um pai com blur/transform prenderia o `fixed` ao tamanho dele. */}
      {open && (
        <div
          id="menu-mobile"
          className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <ul className="wrap flex flex-col pt-2">
            {links.map((l, i) => (
              <li key={l.href} className="border-b border-line">
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="enter flex min-h-[72px] items-center gap-5 text-[28px] font-semibold tracking-[-0.02em]"
                  style={{ "--delay": `${60 + i * 55}ms`, "--rise": "14px", "--dur": "420ms" } as React.CSSProperties}
                >
                  <span className="font-mono text-sm font-normal text-stone">{l.n}</span>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div
            className="wrap enter mt-8 pb-8"
            style={{ "--delay": `${60 + links.length * 55}ms`, "--rise": "14px", "--dur": "420ms" } as React.CSSProperties}
          >
            <a href={whatsappLink()} target="_blank" rel="noopener" className="btn btn-primary w-full">
              Chamar no WhatsApp
            </a>
          </div>
        </div>
      )}
    </>
  );
}
