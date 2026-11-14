import { servicos, faq } from "@/content/home";
import { pacotes, extras, sobConsulta, formatBRL } from "@/content/pacotes";
import { SectionHead } from "./SectionHead";
import { whatsappLink } from "@/lib/site";

export function Servicos() {
  return (
    <section id="servicos" className="scroll-mt-20 flex flex-col justify-center py-20 md:min-h-svh md:py-24" aria-labelledby="servicos-titulo">
      <div className="wrap">
        <SectionHead
          n="01 / Serviços"
          id="servicos-titulo"
          title="Três serviços que se completam"
          sub="Você pode contratar um só ou os três juntos. A marca, o site e o sistema saem do mesmo estúdio e falam a mesma língua."
        />
        <ol data-reveal style={{ "--d": "160ms" } as React.CSSProperties} className="mt-14 grid gap-px border border-line bg-line md:grid-cols-3">
          {servicos.map((s) => (
            <li key={s.n} className="hover-lift flex flex-col bg-paper p-6 md:p-8">
              <span className="font-mono text-sm text-cobalt">{s.n}</span>
              <h3 className="mt-6 text-2xl font-bold tracking-[-0.02em]">{s.titulo}</h3>
              <p className="mt-3 leading-relaxed text-graphite">{s.texto}</p>
              <ul className="mt-auto space-y-2 border-t border-line pt-5 font-mono text-sm text-graphite md:mt-10">
                {s.itens.map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 bg-ink" aria-hidden="true" />
                    {i}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Pacotes() {
  return (
    <section id="pacotes" className="scroll-mt-20 flex flex-col justify-center py-20 md:min-h-svh md:py-24" aria-labelledby="pacotes-titulo">
      <div className="wrap">
        <SectionHead
          n="04 / Pacotes"
          id="pacotes-titulo"
          title="Pacotes com preço fechado"
          sub="Pix à vista ou parcelado em 12x. O valor fica combinado antes de começar, sem surpresa no meio do projeto."
        />

        <ul data-reveal style={{ "--d": "160ms" } as React.CSSProperties} className="mt-14 grid gap-4 md:grid-cols-2 lg:gap-6">
          {pacotes.map((p) => (
            <li
              key={p.id}
              className={`flex flex-col border p-6 lg:p-8 ${p.destaque ? "border-ink bg-ink text-paper" : "border-line bg-white"}`}
            >
              <h3 className="text-2xl font-bold tracking-[-0.02em]">{p.nome}</h3>
              <p className={`mt-2 leading-relaxed ${p.destaque ? "text-[#c9d1de]" : "text-graphite"}`}>{p.resumo}</p>
              <p className="mt-8">
                <span className="block text-[38px] font-bold leading-none tracking-[-0.03em] lg:text-[46px]">
                  {p.parcelas.n}x de {formatBRL(p.parcelas.valor)}
                </span>
                <span className={`mt-2 block font-mono text-sm ${p.destaque ? "text-[#c9d1de]" : "text-graphite"}`}>
                  ou {formatBRL(p.pix)} no Pix
                </span>
              </p>
              <ul className={`mb-8 mt-6 space-y-3 border-t pt-6 text-[15px] ${p.destaque ? "border-graphite" : "border-line"}`}>
                {p.inclui.map((i) => (
                  <li key={i} className="flex gap-3">
                    <span className={`mt-2 h-1.5 w-1.5 shrink-0 ${p.destaque ? "bg-cobalt" : "bg-ink"}`} aria-hidden="true" />
                    {i}
                  </li>
                ))}
              </ul>
              <a
                href={whatsappLink(`Olá, quero saber mais sobre o pacote ${p.nome}.`)}
                target="_blank"
                rel="noopener"
                className={`btn mt-auto ${p.destaque ? "btn-primary" : "btn-ghost"}`}
              >
                Pedir {p.nome}
              </a>
            </li>
          ))}
        </ul>

        <div data-reveal className="mt-4 grid gap-4 md:grid-cols-2 lg:mt-6 lg:gap-6">
          {extras.map((e) => (
            <div key={e.id} className="flex flex-col justify-between gap-4 border border-line bg-white p-6 sm:flex-row sm:items-center">
              <div>
                <p className="label">Extra</p>
                <p className="mt-1 text-xl font-bold tracking-[-0.01em]">{e.nome}</p>
                <p className="mt-1 text-graphite">{e.texto}</p>
                {"novidade" in e && (
                  <div className="mt-4 border-t border-line pt-3">
                    <p className="flex items-center gap-2 font-semibold">
                      <span className="bg-cobalt px-1.5 py-0.5 font-mono text-[11px] font-normal text-white">Novidade</span>
                      {e.novidade.titulo}
                    </p>
                    <p className="mt-1 text-[15px] text-graphite">{e.novidade.texto}</p>
                  </div>
                )}
              </div>
              <p className="shrink-0 sm:text-right">
                {e.precos.map((pr) => (
                  <span key={pr.valor} className="block">
                    {"antes" in pr && <span className="font-mono text-sm text-graphite">{pr.antes} </span>}
                    <strong className="text-[22px] font-bold tracking-[-0.02em]">{formatBRL(pr.valor)}</strong>
                    {"depois" in pr && <span className="font-mono text-sm text-graphite"> {pr.depois}</span>}
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>

        <ul data-reveal className="mt-4 border-t border-ink lg:mt-6">
          {sobConsulta.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 border-b border-line py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xl font-bold tracking-[-0.01em]">{c.nome}</p>
                <p className="mt-1 text-graphite">{c.texto}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-4">
                <span className="font-mono text-sm text-graphite">Valor sob consulta</span>
                <a href={whatsappLink(c.mensagem)} target="_blank" rel="noopener" className="btn btn-ghost min-h-11 px-4 text-[15px]">
                  Pedir orçamento
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Perguntas() {
  return (
    <section id="perguntas" className="scroll-mt-20 flex flex-col justify-center py-20 md:min-h-svh md:py-24" aria-labelledby="perguntas-titulo">
      <div className="wrap">
        <SectionHead n="05 / Perguntas" id="perguntas-titulo" title="Perguntas frequentes" />
        <div className="mt-10 grid grid-cols-12 gap-x-6">
          <ul data-reveal className="col-span-12 md:col-span-9 md:col-start-4">
            {faq.map((f) => (
              <li key={f.q} className="border-b border-line">
                <details className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      className="relative h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-45"
                      aria-hidden="true"
                    >
                      <span className="absolute left-0 top-1/2 h-0.5 w-4 -translate-y-1/2 bg-ink" />
                      <span className="absolute left-1/2 top-0 h-4 w-0.5 -translate-x-1/2 bg-ink" />
                    </span>
                  </summary>
                  <p className="max-w-[640px] pb-6 leading-relaxed text-graphite">{f.a}</p>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
