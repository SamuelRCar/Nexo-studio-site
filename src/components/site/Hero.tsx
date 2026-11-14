import { whatsappLink } from "@/lib/site";
import { menorPrecoPix, formatBRL } from "@/content/pacotes";
import { Magnetic } from "./HeroMotion";
import { HeroPhone } from "./HeroPhone";

/*
  Hero pensado para quem vem do link da bio do Instagram (celular):
  - texto à esquerda, com o preço e o botão do WhatsApp já na primeira tela;
  - à direita, um celular gigante onde um site de exemplo vai rolando (HeroPhone).

  No desktop o hero fica fixo na tela (sticky) por mais 90svh enquanto o site rola dentro do celular;
  em telas menores ele é uma seção normal e o site rola sozinho dentro do celular.

  Entrada (uma vez, CSS):
  rótulo      0ms        400ms  fade
  H1 linhas   0 / 90 / 180ms  650ms  máscara (principal)
  subtítulo   260ms      500ms  sobe 10px
  botões      340ms      500ms  sobe 6px
  celular     380ms      750ms  sobe 40px
  cartões     900 / 1100ms      sobem e depois flutuam
  Com a tela de carregamento (html.pre-run) tudo isso espera 1250ms: entra enquanto a tela sobe.
*/

const d = (ms: number, extra: Record<string, string> = {}) =>
  ({ "--delay": `${ms}ms`, ...extra }) as React.CSSProperties;

export function Hero() {
  return (
    <section id="hero" className="relative overflow-x-clip lg:h-[calc(190svh-72px)]" aria-labelledby="hero-titulo">
      <div className="flex flex-col lg:sticky lg:top-[72px] lg:h-[calc(100svh-72px)]">
        <div className="wrap grid flex-1 grid-cols-12 items-center gap-x-6 gap-y-14 py-10 md:py-14">
          <div className="col-span-12 lg:col-span-6">
            <p className="label enter-fade" style={d(0)}>
              Sites e sistemas para pequenas empresas · Araxá, MG
            </p>
            <h1
              id="hero-titulo"
              className="mt-5 text-[46px] font-bold leading-[0.98] tracking-[-0.035em] sm:text-[64px] xl:text-[76px]"
            >
              <span className="enter-line"><span style={d(0)}>O link da sua bio</span></span>
              <span className="enter-line"><span style={d(90)}>vira cliente no</span></span>
              <span className="enter-line"><span style={d(180)}>WhatsApp.</span></span>
            </h1>
            <p className="enter mt-6 max-w-[540px] text-[17px] leading-relaxed text-graphite sm:text-lg" style={d(260)}>
              Criamos o site simples que leva o cliente ao seu WhatsApp e o painel que organiza os pedidos. Site a
              partir de <strong className="font-semibold text-ink">{formatBRL(menorPrecoPix)}</strong> no Pix.
            </p>
            <div className="enter mt-8 flex flex-col gap-3 sm:flex-row" style={d(340, { "--rise": "6px" })}>
              <Magnetic>
                <a href={whatsappLink()} target="_blank" rel="noopener" className="btn btn-primary">
                  Chamar no WhatsApp <span className="btn-arrow" aria-hidden="true">→</span>
                </a>
              </Magnetic>
              <a href="#contato" className="btn btn-ghost">
                Pedir orçamento
              </a>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-6" aria-hidden="true">
            <HeroPhone />
          </div>
        </div>
      </div>
    </section>
  );
}
