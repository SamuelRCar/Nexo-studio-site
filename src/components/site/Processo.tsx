"use client";

// Momento da página: ao entrar na seção, a linha desenha da esquerda para a direita
// e cada etapa acende em cobalto quando a linha passa por ela (causa → efeito).
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { passos } from "@/content/home";

const LINE_MS = 1.4;

export function Processo() {
  const reduce = useReducedMotion();

  return (
    <LazyMotion features={domAnimation} strict>
    <section
      id="processo"
      className="scroll-mt-20 flex flex-col justify-center bg-ink py-20 text-paper md:min-h-svh md:py-24"
      aria-labelledby="processo-titulo"
    >
      <div className="wrap">
        <header className="grid grid-cols-12 gap-x-6 gap-y-3 border-t border-paper pt-6">
          <p data-reveal className="col-span-12 font-mono text-[13px] tracking-[0.04em] text-[#a9b3c4] md:col-span-3">
            03 / Como funciona
          </p>
          <div className="col-span-12 md:col-span-9">
            <h2 id="processo-titulo" data-reveal="mask" className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[48px]">
              <span>Do primeiro contato ao site no ar em quatro etapas</span>
            </h2>
            <p className="mt-4 max-w-[560px] text-lg leading-relaxed text-[#c9d1de]">
              Você sabe em que etapa o projeto está e o que vem depois, sem precisar perguntar.
            </p>
          </div>
        </header>

        <m.ol
          className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6"
          initial="off"
          whileInView="on"
          viewport={{ once: true, amount: 0.5 }}
        >
          {/* trilho */}
          <span className="absolute left-0 right-0 top-[7px] hidden h-px bg-graphite md:block" aria-hidden="true" />
          <m.span
            className="absolute left-0 right-0 top-[7px] hidden h-px origin-left bg-cobalt md:block"
            aria-hidden="true"
            variants={{ off: { scaleX: reduce ? 1 : 0 }, on: { scaleX: 1 } }}
            transition={{ duration: reduce ? 0 : LINE_MS, ease: [0.65, 0, 0.35, 1] }}
          />
          {passos.map((p, i) => {
            const at = reduce ? 0 : (i / (passos.length - 1)) * LINE_MS * 0.92;
            return (
              <li key={p.n} className="relative">
                <m.span
                  className="relative z-10 block h-[15px] w-[15px] border border-paper"
                  aria-hidden="true"
                  variants={{
                    off: { backgroundColor: "#111111", borderColor: "#F2F5FA" },
                    on: { backgroundColor: "#2F5FE3", borderColor: "#2F5FE3" },
                  }}
                  transition={{ delay: at, duration: 0.2 }}
                />
                <p className="mt-6 font-mono text-sm text-[#a9b3c4]">{p.n}</p>
                <h3 className="mt-2 text-2xl font-bold tracking-[-0.02em]">{p.titulo}</h3>
                <p className="mt-3 leading-relaxed text-[#c9d1de]">{p.texto}</p>
              </li>
            );
          })}
        </m.ol>
      </div>
    </section>
    </LazyMotion>
  );
}
