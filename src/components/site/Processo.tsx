"use client";

// Momento da página: ao entrar na seção, a linha desenha da esquerda para a direita
// e cada etapa acende em cobalto quando a linha passa por ela (causa → efeito).
// Seção compacta: um título curto, uma linha de apoio e quatro etapas lado a lado (2×2 no celular).
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { passos } from "@/content/home";

const LINE_MS = 1.2;

export function Processo() {
  const reduce = useReducedMotion();

  return (
    <LazyMotion features={domAnimation} strict>
      <section id="processo" className="scroll-mt-20 bg-ink py-12 text-paper md:py-14" aria-labelledby="processo-titulo">
        <div className="wrap">
          <header className="flex flex-col gap-3 border-t border-paper pt-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p data-reveal className="font-mono text-[13px] tracking-[0.04em] text-[#a9b3c4]">
                03 / Como funciona
              </p>
              <h2
                id="processo-titulo"
                data-reveal="mask"
                className="mt-2 text-[28px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[36px]"
              >
                <span>Do contato ao site no ar</span>
              </h2>
            </div>
            <p data-reveal style={{ "--d": "100ms" } as React.CSSProperties} className="max-w-[400px] text-[15px] leading-relaxed text-[#c9d1de]">
              Quatro etapas, com prazo e valor combinados por escrito antes de começar.
            </p>
          </header>

          <m.ol
            className="relative mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:mt-10 md:grid-cols-4 md:gap-6"
            initial="off"
            whileInView="on"
            viewport={{ once: true, amount: 0.5 }}
          >
            {/* trilho */}
            <span className="absolute left-0 right-0 top-[6px] hidden h-px bg-graphite md:block" aria-hidden="true" />
            <m.span
              className="absolute left-0 right-0 top-[6px] hidden h-px origin-left bg-cobalt md:block"
              aria-hidden="true"
              variants={{ off: { scaleX: reduce ? 1 : 0 }, on: { scaleX: 1 } }}
              transition={{ duration: reduce ? 0 : LINE_MS, ease: [0.65, 0, 0.35, 1] }}
            />
            {passos.map((p, i) => {
              const at = reduce ? 0 : (i / (passos.length - 1)) * LINE_MS * 0.92;
              return (
                <li key={p.n} className="relative">
                  <m.span
                    className="relative z-10 block h-[13px] w-[13px] border border-paper"
                    aria-hidden="true"
                    variants={{
                      off: { backgroundColor: "#111111", borderColor: "#F2F5FA" },
                      on: { backgroundColor: "#2F5FE3", borderColor: "#2F5FE3" },
                    }}
                    transition={{ delay: at, duration: 0.2 }}
                  />
                  <h3 className="mt-4 flex items-baseline gap-2 text-[19px] font-bold tracking-[-0.02em]">
                    <span className="font-mono text-[12px] font-normal text-[#a9b3c4]">{p.n}</span>
                    {p.titulo}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#c9d1de]">{p.texto}</p>
                </li>
              );
            })}
          </m.ol>
        </div>
      </section>
    </LazyMotion>
  );
}
