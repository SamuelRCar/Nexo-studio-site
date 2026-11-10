import Image from "next/image";
import { whatsappLink } from "@/lib/site";
import { pacotes, formatBRL } from "@/content/pacotes";

/*
  Entrada (uma vez, CSS):
  H1 linhas   0 / 90ms   650ms  máscara      (principal)
  rótulo      0ms        400ms  fade         (decoração)
  subtítulo   220ms      500ms  sobe 10px
  botões      300ms      500ms  sobe 6px
  navegador   180ms      700ms  sobe 28px
  celular     380ms      700ms  sobe 44px    (chega por último, na frente)
*/

const d = (ms: number, extra: Record<string, string> = {}) =>
  ({ "--delay": `${ms}ms`, ...extra }) as React.CSSProperties;

export function Hero() {
  const menorPreco = Math.min(...pacotes.map((p) => p.preco));

  return (
    <section id="hero" className="relative flex min-h-[calc(100svh-72px)] flex-col" aria-labelledby="hero-titulo">
      <div className="wrap grid flex-1 grid-cols-12 items-center gap-x-6 gap-y-10 py-12 md:py-16">
        <div className="col-span-12 lg:col-span-6">
          <p className="label enter-fade" style={d(0)}>
            Estúdio digital em Montes Claros, MG
          </p>
          <h1
            id="hero-titulo"
            className="mt-5 text-[44px] font-bold leading-[0.98] tracking-[-0.035em] sm:text-[60px] xl:text-[76px]"
          >
            <span className="enter-line"><span style={d(0)}>Sites e sistemas</span></span>
            <span className="enter-line"><span style={d(90)}>para pequenas empresas</span></span>
          </h1>
          <p
            className="enter mt-6 max-w-[520px] text-lg leading-relaxed text-graphite"
            style={d(220)}
          >
            Criamos a landing page que leva o cliente ao seu WhatsApp, o sistema que organiza a operação e
            a marca que une tudo. Landing pronta a partir de{" "}
            <strong className="font-semibold text-ink">{formatBRL(menorPreco)}</strong>.
          </p>
          <div
            className="enter mt-8 flex flex-col gap-3 sm:flex-row"
            style={d(300, { "--rise": "6px" })}
          >
            <a href={whatsappLink()} target="_blank" rel="noopener" className="btn btn-primary">
              Chamar no WhatsApp <span className="btn-arrow" aria-hidden="true">→</span>
            </a>
            <a href="#contato" className="btn btn-ghost">
              Pedir orçamento
            </a>
          </div>
        </div>

        <div className="relative col-span-12 lg:col-span-6" aria-hidden="true">
          <div
            className="enter overflow-hidden border border-line bg-white shadow-[0_30px_60px_-30px_rgba(17,17,17,0.35)]"
            style={d(180, { "--rise": "28px", "--dur": "700ms" })}
          >
            <div className="flex h-8 items-center gap-1.5 border-b border-line px-3">
              <span className="h-2 w-2 rounded-full bg-line" />
              <span className="h-2 w-2 rounded-full bg-line" />
              <span className="h-2 w-2 rounded-full bg-line" />
            </div>
            <Image
              src="/work/saas.png"
              alt=""
              width={1878}
              height={1320}
              priority
              sizes="(min-width: 1024px) 600px, 100vw"
              className="block h-auto w-full"
            />
          </div>
          <div
            className="enter absolute -bottom-8 right-2 w-[30%] min-w-[120px] max-w-[200px] sm:right-6"
            style={d(380, { "--rise": "44px", "--dur": "700ms" })}
          >
            {/* recorte só do aparelho dentro do mockup 1384×2592 (corpo em x 218–1158, y 165–2175) */}
            <div className="aspect-[940/2010] overflow-hidden rounded-[13%/6%] shadow-[0_24px_40px_-12px_rgba(17,17,17,0.45)]">
              <Image
                src="/work/mobile.png"
                alt=""
                width={1384}
                height={2592}
                sizes="300px"
                priority
                className="block h-auto max-w-none"
                style={{ width: "147.23%", marginLeft: "-23.19%", marginTop: "-17.55%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
