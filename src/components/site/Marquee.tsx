"use client";

import { useState } from "react";

const itens = [
  "Restaurantes",
  "Lojas de roupa",
  "Advocacia",
  "Clínicas",
  "Barbearias",
  "Imobiliárias",
  "Escolas",
  "Serviços locais",
];

/** Faixa escura com os tipos de negócio atendidos. Anda devagar, para ao passar o mouse e tem botão de pausa. */
export function Marquee() {
  const [parado, setParado] = useState(false);

  return (
    <section aria-label="Para quem a NEXO trabalha" className="bg-ink text-paper">
      <div className="wrap flex items-center gap-5 py-1 sm:gap-8">
        <p className="shrink-0 font-mono text-[13px] text-[#a9b3c4]">Feito para</p>
        <div className="marquee relative min-w-0 flex-1 overflow-hidden py-4" data-paused={parado || undefined}>
          <div className="marquee-track flex w-max">
            {[0, 1].map((copia) => (
              <ul
                key={copia}
                aria-hidden={copia === 1 || undefined}
                className="flex shrink-0 items-center gap-10 pr-10 font-mono text-[15px]"
              >
                {itens.map((t) => (
                  <li key={t} className="flex items-center gap-10 whitespace-nowrap">
                    {t}
                    <span className="h-1.5 w-1.5 bg-cobalt" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <button
          type="button"
          aria-pressed={parado}
          onClick={() => setParado((v) => !v)}
          className="min-h-11 shrink-0 px-1 font-mono text-xs text-[#a9b3c4] transition-colors hover:text-paper"
        >
          {parado ? "Retomar" : "Pausar"}
        </button>
      </div>
    </section>
  );
}
