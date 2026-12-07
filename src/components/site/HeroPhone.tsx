"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { m, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import tamanhos from "@/content/exemplos.generated.json";

/*
  Celular gigante do hero. Dentro dele roda um site de exemplo (a página da churrascaria).
  - Desktop (≥1024px): o hero fica fixo na tela e o site vai rolando DENTRO do celular conforme você rola a página.
  - Celular/tablet: a tela do aparelho é uma área de rolagem de verdade; a pessoa arrasta o site com o dedo.
  - Movimento reduzido: o celular mostra só o início do site, parado.
*/

const FOTO = tamanhos["hero-phone"].mobile; // 780 × ~6000
const MAX_TELAS = 3; // até quantas alturas de tela o site rola dentro do celular
const PIN_SVH = 90; // quanto o hero fica fixo (em svh) no desktop

const limitar = (v: number) => Math.min(1, Math.max(0, v));

export function HeroPhone() {
  const reduzir = useReducedMotion();
  const telaRef = useRef<HTMLDivElement>(null);
  const [tela, setTela] = useState({ w: 300, h: 650 });
  const pinPx = useMotionValue(800);
  const percurso = useMotionValue(0);
  const [largo, setLargo] = useState(true);
  const [arrastou, setArrastou] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const aplicar = () => setLargo(mq.matches);
    aplicar();
    mq.addEventListener("change", aplicar);
    return () => mq.removeEventListener("change", aplicar);
  }, []);

  useEffect(() => {
    const el = telaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setTela({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const aoRedimensionar = () => pinPx.set((window.innerHeight * PIN_SVH) / 100);
    aoRedimensionar();
    window.addEventListener("resize", aoRedimensionar);
    return () => window.removeEventListener("resize", aoRedimensionar);
  }, [pinPx]);

  const alturaImagem = (tela.w * FOTO.h) / FOTO.w;
  const total = Math.max(0, Math.min(alturaImagem - tela.h, tela.h * MAX_TELAS));
  useEffect(() => {
    percurso.set(reduzir || !largo ? 0 : total);
  }, [total, reduzir, largo, percurso]);

  // o hero está no topo da página: rolar a página = progresso do hero fixo
  const { scrollY } = useScroll();
  const y = useTransform([scrollY, pinPx, percurso], ([sy, pin, pc]: number[]) => -pc * limitar(sy / pin));

  return (
    <div className="relative mx-auto w-[min(76%,300px)] lg:w-[clamp(270px,22vw,340px)]">
      {/* cartões que mostram o painel funcionando: ficam do lado de fora da tela do aparelho */}
      <div className="enter pointer-events-none absolute -right-2 top-[12%] z-20 sm:left-[calc(100%-40px)] sm:right-auto xl:left-[calc(100%-22px)]" style={{ "--delay": "900ms", "--rise": "16px" } as React.CSSProperties}>
        <div className="float w-[132px] border border-line bg-white p-2.5 shadow-[0_18px_30px_-16px_rgba(17,17,17,0.35)] sm:w-[158px] sm:p-3">
          <p className="font-mono text-[10px] text-cobalt sm:text-[11px]">● novo pedido</p>
          <p className="mt-1 text-[12px] font-semibold leading-tight text-ink sm:text-[13px]">Ana S. quer um site simples</p>
          <p className="mt-0.5 font-mono text-[10px] text-stone sm:text-[11px]">pelo formulário · agora</p>
        </div>
      </div>
      <div className="enter pointer-events-none absolute -left-2 bottom-[12%] z-20 sm:left-auto sm:right-[calc(100%-40px)] xl:right-[calc(100%-22px)]" style={{ "--delay": "1100ms", "--rise": "16px" } as React.CSSProperties}>
        <div className="float float-b w-[128px] border border-line bg-white p-2.5 shadow-[0_18px_30px_-16px_rgba(17,17,17,0.35)] sm:w-[152px] sm:p-3">
          <p className="font-mono text-[10px] text-ok sm:text-[11px]">✓ parcela recebida</p>
          <p className="mt-1 text-[14px] font-bold leading-tight text-ink sm:text-base">+ R$ 200,00</p>
          <p className="mt-0.5 font-mono text-[10px] text-stone sm:text-[11px]">Site básico · 2 de 12</p>
        </div>
      </div>

      {/* aparelho */}
      <div
        className="enter relative aspect-[390/844] rounded-[40px] bg-ink p-[9px] shadow-[0_40px_70px_-28px_rgba(17,17,17,0.55)] lg:rounded-[46px] lg:p-[10px]"
        style={{ "--delay": "380ms", "--rise": "40px", "--dur": "750ms" } as React.CSSProperties}
      >
        <span className="absolute left-1/2 top-[17px] z-10 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-ink lg:top-[19px]" aria-hidden="true" />
        <div
          ref={telaRef}
          tabIndex={-1}
          data-lenis-prevent={largo ? undefined : ""}
          onScroll={arrastou ? undefined : () => setArrastou(true)}
          className="phone-tela relative h-full w-full rounded-[32px] bg-white lg:rounded-[37px]"
        >
          <m.div style={{ y }}>
            <Image
              src="/exemplos/hero-phone.webp"
              alt=""
              width={FOTO.w}
              height={FOTO.h}
              sizes="(min-width: 1024px) 340px, 300px"
              unoptimized
              loading="eager"
              fetchPriority="low"
              className="block h-auto w-full"
            />
          </m.div>
        </div>
        <span
          className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/85 px-3 py-1.5 font-mono text-[11px] text-white transition-opacity duration-300 lg:hidden ${arrastou ? "opacity-0" : "opacity-100"}`}
        >
          ↕ arraste para ver o site
        </span>
      </div>
    </div>
  );
}
