"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  m,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import type { Caso } from "@/content/portfolio";
import { getLenis } from "@/lib/lenis";
import { Portfolio } from "./Portfolio";
import { ScrambleText } from "./ScrambleText";

/*
  Vitrine em tela cheia. O palco fica preso na tela enquanto a rolagem passa pelos exemplos, um por vez.
  Cada exemplo é a PÁGINA INTEIRA do site, de ponta a ponta da tela, e sobe por dentro enquanto você rola
  (início, cardápio, contato…). Entre um exemplo e outro, o atual sai inclinado para cima e o próximo entra
  de baixo (perspectiva 3D em CSS, sem WebGL).

  Duas posições vêm da rolagem:
    x  linear, de -BORDA a n-1+BORDA        → quanto a página rola por dentro do exemplo
    p  com pausas, de 0 a n-1               → a troca entre exemplos (3D)

  Exemplo i:
    rola por dentro      x de i-PAUSA a i+PAUSA (o primeiro e o último ganham folga com BORDA)
    entra                p de i-1 a i:   y 60% → 0, rotateX -20° → 0, escala .86 → 1
    sai                  p de i a i+1:   y 0 → -34%, rotateX 0 → 12°, escala 1 → .9, some no fim
*/

const PASSO_SVH = 130; // rolagem (em svh) que cada exemplo ocupa
const PAUSA = 0.28; // metade da janela em que o exemplo fica parado no palco, rolando por dentro
const BORDA = PAUSA; // folga no começo e no fim, para o primeiro e o último também rolarem por dentro

const limitar = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const suavizar = (x: number) => x * x * (3 - 2 * x);

/** Posição com pausas: fica em cada inteiro enquanto a página rola por dentro e só então troca. */
function comPausas(x: number, n: number) {
  const v = limitar(x, 0, n - 1);
  const i = Math.min(Math.floor(v), n - 2);
  const f = v - i;
  const g = f <= PAUSA ? 0 : f >= 1 - PAUSA ? 1 : suavizar((f - PAUSA) / (1 - 2 * PAUSA));
  return i + g;
}

function Slide({
  caso,
  i,
  n,
  x,
  p,
  palco,
  carregar,
}: {
  caso: Caso;
  i: number;
  n: number;
  x: MotionValue<number>;
  p: MotionValue<number>;
  palco: { w: number; h: number };
  carregar: boolean;
}) {
  const faixa = [i - 1, i, i + 1];
  const y = useTransform(p, faixa, ["60%", "0%", "-34%"]);
  const rotateX = useTransform(p, faixa, [-20, 0, 12]);
  const rotateY = useTransform(p, faixa, [8, 0, -8]);
  const scale = useTransform(p, faixa, [0.86, 1, 0.9]);
  const opacity = useTransform(p, [i - 1, i - 0.65, i, i + 0.45, i + 1], [0, 1, 1, 1, 0]);

  // quanto a imagem (largura do palco, altura proporcional) passa da altura do palco = quanto ela rola por dentro
  const celular = palco.w < 768;
  const dim = celular ? caso.tamanho?.mobile : caso.tamanho?.desktop;
  const alturaImagem = dim ? (palco.w * dim.h) / dim.w : palco.h;
  const percurso = useMotionValue(0);
  useEffect(() => {
    percurso.set(Math.max(0, alturaImagem - palco.h));
  }, [alturaImagem, palco.h, percurso]);

  const inicio = i === 0 ? -BORDA : i - PAUSA;
  const fim = i === n - 1 ? n - 1 + BORDA : i + PAUSA;
  const interno = useTransform([x, percurso], ([v, pc]: number[]) => -pc * limitar((v - inicio) / (fim - inicio)));

  const dd = caso.tamanho?.desktop;
  const dm = caso.tamanho?.mobile;

  return (
    <m.div
      className="absolute inset-0 overflow-hidden bg-white shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)]"
      style={{ y, rotateX, rotateY, scale, opacity, willChange: "transform, opacity" }}
      aria-hidden="true"
    >
      {carregar && (
        <m.div style={{ y: interno }} className="w-full">
          <Image
            src={caso.imagem}
            alt=""
            width={dd?.w ?? 1440}
            height={dd?.h ?? 900}
            sizes="100vw"
            unoptimized
            className="hidden h-auto w-full md:block"
          />
          <Image
            src={caso.imagemMobile ?? caso.imagem}
            alt=""
            width={dm?.w ?? dd?.w ?? 780}
            height={dm?.h ?? dd?.h ?? 1688}
            sizes="100vw"
            unoptimized
            className="block h-auto w-full md:hidden"
          />
        </m.div>
      )}
    </m.div>
  );
}

export function Vitrine({ casos }: { casos: Caso[] }) {
  const reduzir = useReducedMotion();
  const n = casos.length;
  const secao = useRef<HTMLElement>(null);
  const palcoRef = useRef<HTMLDivElement>(null);
  const [palco, setPalco] = useState({ w: 1440, h: 828 });
  const [ativo, setAtivo] = useState(0);

  useEffect(() => {
    const el = palcoRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setPalco({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [reduzir, n]);

  // progresso da rolagem enquanto o palco está fixo: do topo da seção (sob o header) até o fim dela
  const { scrollYProgress } = useScroll({ target: secao, offset: ["start 72px", "end end"] });
  const x = useTransform(scrollYProgress, (v) => limitar(v) * (n - 1 + 2 * BORDA) - BORDA);
  const p = useTransform(x, (v) => (n < 2 ? 0 : comPausas(v, n)));
  const dica = useTransform(x, [-BORDA, 0.15], [1, 0]);

  useMotionValueEvent(p, "change", (v) => {
    const a = Math.min(n - 1, Math.max(0, Math.round(v)));
    setAtivo(a);
  });

  if (n === 0) return null;
  if (reduzir || n < 2) return <Portfolio casos={casos} />;

  const irPara = (i: number) => {
    const el = secao.current;
    if (!el) return;
    const topo = el.getBoundingClientRect().top + window.scrollY - 72;
    // centro da janela de pausa de cada exemplo
    const alvo = topo + (i + BORDA) * ((window.innerHeight * PASSO_SVH) / 100);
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
      style={{ height: `calc(100svh - 72px + ${(n - 1 + 2 * BORDA) * PASSO_SVH}svh)` }}
    >
      <div className="sticky top-[72px] h-[calc(100svh-72px)] overflow-hidden bg-ink">
        {/* palco 3D com os exemplos em tela cheia */}
        <div ref={palcoRef} className="absolute inset-0" style={{ perspective: "1600px" }}>
          {casos.map((c, i) => (
            <Slide key={c.slug} caso={c} i={i} n={n} x={x} p={p} palco={palco} carregar={Math.abs(i - ativo) <= 1} />
          ))}
        </div>

        {/* título da seção: sem selo na tela (o exemplo ocupa tudo), mas continua para leitores de tela e buscadores */}
        <h2 id="portfolio-titulo" className="sr-only">
          Projetos entregues
        </h2>

        {/* índice */}
        <ol className="absolute right-2 top-1/2 z-10 -translate-y-1/2 md:right-6" aria-label="Exemplos">
          {casos.map((c, i) => (
            <li key={c.slug}>
              <button
                type="button"
                onClick={() => irPara(i)}
                aria-current={i === ativo ? "true" : undefined}
                aria-label={`Ver exemplo ${c.titulo}`}
                className="flex h-11 w-10 items-center justify-center"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center font-mono text-[11px] tabular-nums transition-colors ${i === ativo ? "bg-cobalt text-white" : "bg-paper/90 text-graphite hover:bg-white"}`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {/* informações do exemplo atual */}
        {/* translúcido, só com contorno: o exemplo continua visível por trás */}
        <div className="absolute bottom-[88px] left-4 z-10 w-[min(340px,calc(100%-72px))] border border-white/60 bg-ink/30 p-3 text-white backdrop-blur-[6px] md:bottom-10 md:left-10 md:p-4">
          <p className="font-mono text-[11px] tabular-nums text-white/90 md:text-[12px]">
            {String(ativo + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            <span className="ml-3 text-white/75">{atual.tipo}</span>
          </p>
          <p
            className="mt-1 text-[18px] font-bold leading-[1.05] tracking-[-0.02em] md:min-h-[2.1em] md:text-[24px]"
            aria-live="polite"
          >
            <ScrambleText text={atual.titulo} />
          </p>
          {/* altura reservada: trocar de exemplo não empurra o resto. No celular o cartão mostra só contador e nome. */}
          <div className="mt-1.5 hidden min-h-[3.6rem] md:block">
            <p
              key={ativo}
              className="enter text-[13px] leading-relaxed text-white/90"
              style={{ "--dur": "460ms", "--rise": "10px" } as React.CSSProperties}
            >
              {atual.resumo}
            </p>
          </div>
        </div>

        <m.p
          style={{ opacity: dica }}
          className="pointer-events-none absolute bottom-[88px] right-14 z-10 hidden border border-white/60 bg-ink/30 px-3 py-2 font-mono text-xs text-white backdrop-blur-[6px] md:bottom-10 md:right-20 md:block"
          aria-hidden="true"
        >
          Role para ver o site inteiro ↓
        </m.p>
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
