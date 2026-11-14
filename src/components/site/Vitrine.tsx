"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { m, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import type { Caso } from "@/content/portfolio";
import { getLenis } from "@/lib/lenis";
import { Portfolio } from "./Portfolio";
import { ScrambleText } from "./ScrambleText";

/*
  Vitrine fixada: o palco fica preso na tela enquanto a rolagem passa pelos exemplos, um por vez.
  Cada exemplo sobe de baixo inclinado, endireita, para um instante e sai para cima inclinando para o outro lado
  (perspectiva 3D em CSS, sem WebGL). O celular anda um pouco mais rápido que o navegador, para dar profundidade.

  Linha do tempo por exemplo i (p = posição contínua, i = exemplo ativo):
    p = i-1 → i   entra:  y 58% → 0, rotateX -22° → 0, escala .9 → 1, opacidade 0 → 1
    p = i         parado (28% da rolagem de cada passo)
    p = i → i+1   sai:    y 0 → -30%, rotateX 0 → 14°, escala 1 → .9, opacidade 1 → 0
*/

const PASSO_SVH = 90; // quanto de rolagem (em svh) cada exemplo ocupa
const PAUSA = 0.28; // fração de cada passo em que o exemplo fica parado

const suavizar = (x: number) => x * x * (3 - 2 * x);
function comPausa(f: number) {
  if (f <= PAUSA) return 0;
  if (f >= 1 - PAUSA) return 1;
  return suavizar((f - PAUSA) / (1 - 2 * PAUSA));
}

function Slide({ caso, i, p }: { caso: Caso; i: number; p: MotionValue<number> }) {
  const faixa = [i - 1, i, i + 1];
  const y = useTransform(p, faixa, ["58%", "0%", "-30%"]);
  const rotateX = useTransform(p, faixa, [-22, 0, 14]);
  const rotateY = useTransform(p, faixa, [9, 0, -9]);
  const scale = useTransform(p, faixa, [0.9, 1, 0.9]);
  const opacity = useTransform(p, [i - 1, i - 0.55, i, i + 0.45, i + 1], [0, 0.9, 1, 0.9, 0]);
  const celularY = useTransform(p, faixa, ["46%", "0%", "-70%"]);

  return (
    <m.div
      className="absolute inset-0 grid place-items-center"
      style={{ y, rotateX, rotateY, scale, opacity, willChange: "transform, opacity", transformStyle: "preserve-3d" }}
      aria-hidden="true"
    >
      <div className="relative w-[min(100%,820px)]">
        <div className="overflow-hidden border border-line bg-white shadow-[0_40px_80px_-40px_rgba(17,17,17,0.5)]">
          <div className="flex h-7 items-center gap-1.5 border-b border-line bg-paper px-3">
            <span className="h-2 w-2 rounded-full bg-line" />
            <span className="h-2 w-2 rounded-full bg-line" />
            <span className="h-2 w-2 rounded-full bg-line" />
          </div>
          <div className="aspect-[16/10]">
            <Image
              src={caso.imagem}
              alt=""
              width={1440}
              height={900}
              sizes="(min-width: 1024px) 820px, 100vw"
              unoptimized={caso.imagem.startsWith("http")}
              className="h-full w-full object-cover object-top"
            />
          </div>
        </div>
        {caso.imagemMobile && (
          <m.div
            className="absolute -bottom-6 -right-2 w-[22%] min-w-[84px] sm:-right-6"
            style={{ y: celularY }}
          >
            <div className="aspect-[390/844] overflow-hidden rounded-[18px] border-[4px] border-ink bg-ink shadow-[0_24px_40px_-12px_rgba(17,17,17,0.5)]">
              <Image
                src={caso.imagemMobile}
                alt=""
                width={780}
                height={1688}
                sizes="180px"
                unoptimized={caso.imagemMobile.startsWith("http")}
                className="h-full w-full object-cover object-top"
              />
            </div>
          </m.div>
        )}
      </div>
    </m.div>
  );
}

export function Vitrine({ casos }: { casos: Caso[] }) {
  const reduzir = useReducedMotion();
  const n = casos.length;
  const secao = useRef<HTMLElement>(null);
  const [ativo, setAtivo] = useState(0);

  // progresso da rolagem enquanto o palco está fixo: do topo da seção (sob o header) até o fim dela
  const { scrollYProgress } = useScroll({ target: secao, offset: ["start 72px", "end end"] });
  const p = useTransform(scrollYProgress, (v) => {
    if (n < 2) return 0;
    const x = Math.min(Math.max(v, 0), 1) * (n - 1);
    const i = Math.min(Math.floor(x), n - 2);
    return i + comPausa(x - i);
  });
  useMotionValueEvent(p, "change", (v) => setAtivo(Math.min(n - 1, Math.max(0, Math.round(v)))));
  const dica = useTransform(p, [0, 0.3], [1, 0]);

  if (n === 0) return null;
  if (reduzir || n < 2) return <Portfolio casos={casos} />;

  const irPara = (i: number) => {
    const el = secao.current;
    if (!el) return;
    const topo = el.getBoundingClientRect().top + window.scrollY - 72;
    const alvo = topo + i * (window.innerHeight * PASSO_SVH) / 100;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(alvo, { duration: 1.2 });
    else window.scrollTo({ top: alvo, behavior: "smooth" });
  };

  const atual = casos[ativo];

  return (
    <section
      ref={secao}
      id="portfolio"
      aria-labelledby="portfolio-titulo"
      className="relative"
      style={{ height: `calc(100svh - 72px + ${(n - 1) * PASSO_SVH}svh)` }}
    >
      <div className="sticky top-[72px] h-[calc(100svh-72px)] overflow-hidden">
        <div className="wrap grid h-full grid-cols-12 gap-x-6 py-4 md:py-8">
          {/* texto */}
          <div className="relative z-10 order-2 col-span-12 flex flex-col justify-between lg:order-1 lg:col-span-4 lg:pr-4">
            <div className="hidden border-t border-ink pt-5 lg:block">
              <p className="label">02 / Portfólio</p>
              <h2 id="portfolio-titulo" className="mt-3 text-[40px] font-bold leading-[1.05] tracking-[-0.03em]">
                Projetos entregues
              </h2>
            </div>
            <h2 id="portfolio-titulo-m" className="sr-only lg:hidden">
              Projetos entregues
            </h2>

            <div className="mt-2 lg:mt-0">
              <p className="font-mono text-sm tabular-nums text-cobalt">
                {String(ativo + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                <span className="ml-3 text-stone">{atual.tipo}</span>
              </p>
              <p className="mt-2 min-h-[2.1em] text-[30px] font-bold leading-[1.05] tracking-[-0.025em] md:text-[40px]" aria-live="polite">
                <ScrambleText text={atual.titulo} />
              </p>
              {/* altura reservada para 3 linhas: trocar de exemplo não empurra o resto da coluna */}
              <div className="mt-3 min-h-[5.25rem]">
                <p
                  key={ativo}
                  className="enter max-w-[420px] text-[16px] leading-relaxed text-graphite md:text-lg"
                  style={{ "--dur": "460ms", "--rise": "10px" } as React.CSSProperties}
                >
                  {atual.resumo}
                </p>
              </div>
            </div>

            <ol className="mt-4 hidden border-t border-line lg:block" aria-label="Exemplos">
              {casos.map((c, i) => (
                <li key={c.slug} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => irPara(i)}
                    aria-current={i === ativo ? "true" : undefined}
                    aria-label={`Ver exemplo ${c.titulo}`}
                    className={`flex min-h-10 w-full items-center gap-3 text-left font-mono text-[14px] transition-colors ${i === ativo ? "text-ink" : "text-stone hover:text-ink"}`}
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 transition-colors ${i === ativo ? "bg-cobalt" : "bg-line"}`} aria-hidden="true" />
                    <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="truncate">{c.titulo}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* palco 3D */}
          <div
            className="relative order-1 col-span-12 h-[46%] min-h-[220px] lg:order-2 lg:col-span-8 lg:h-full"
            style={{ perspective: "1500px" }}
          >
            {casos.map((c, i) => (
              <Slide key={c.slug} caso={c} i={i} p={p} />
            ))}
            <m.p
              style={{ opacity: dica }}
              className="pointer-events-none absolute bottom-0 left-0 font-mono text-xs text-stone"
              aria-hidden="true"
            >
              Role para ver os próximos ↓
            </m.p>
          </div>
        </div>
      </div>

      {/* todos os exemplos em texto, para leitores de tela e buscadores */}
      <ul className="sr-only">
        {casos.map((c) => (
          <li key={c.slug}>
            {c.titulo}, {c.tipo}. {c.resumo}
          </li>
        ))}
      </ul>
    </section>
  );
}
