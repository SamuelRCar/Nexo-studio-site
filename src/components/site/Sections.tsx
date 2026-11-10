import Image from "next/image";
import { servicos, faq } from "@/content/home";
import { pacotes, adicional, formatBRL } from "@/content/pacotes";
import type { Caso } from "@/content/portfolio";
import { whatsappLink } from "@/lib/site";

function SectionHead({ n, title, sub, id }: { n: string; title: string; sub?: string; id: string }) {
  return (
    <header className="grid grid-cols-12 gap-x-6 gap-y-3 border-t border-ink pt-6">
      <p className="label col-span-12 md:col-span-3">{n}</p>
      <div className="col-span-12 md:col-span-9">
        <h2 id={id} className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[48px]">
          {title}
        </h2>
        {sub && <p className="mt-4 max-w-[560px] text-lg leading-relaxed text-graphite">{sub}</p>}
      </div>
    </header>
  );
}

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
        <ol className="mt-14 grid gap-px border border-line bg-line md:grid-cols-3">
          {servicos.map((s) => (
            <li key={s.n} className="flex flex-col bg-paper p-6 md:p-8">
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

export function Portfolio({ casos }: { casos: Caso[] }) {
  if (casos.length === 0) return null;
  return (
    <section id="portfolio" className="scroll-mt-20 flex flex-col justify-center py-20 md:min-h-svh md:py-24" aria-labelledby="portfolio-titulo">
      <div className="wrap">
        <SectionHead
          n="02 / Portfólio"
          id="portfolio-titulo"
          title="Projetos entregues"
          sub="Sites, sistemas e marcas que já estão no ar, feitos do primeiro rascunho à publicação."
        />
        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {casos.map((c) => {
            const inner = (
              <>
                <div className="frame aspect-[4/3] border border-line bg-white">
                  <Image
                    src={c.imagem}
                    alt={`Tela do projeto ${c.titulo}`}
                    width={900}
                    height={675}
                    sizes="(min-width: 768px) 400px, 100vw"
                    unoptimized={c.imagem.startsWith("http")}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <h3 className="text-xl font-bold tracking-[-0.02em]">{c.titulo}</h3>
                  <span className="label shrink-0">{c.tipo}</span>
                </div>
                <p className="mt-2 leading-relaxed text-graphite">{c.resumo}</p>
              </>
            );
            return (
              <li key={c.slug}>
                {c.link ? (
                  <a href={c.link} target="_blank" rel="noopener" className="card-link block">
                    {inner}
                  </a>
                ) : (
                  <div>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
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
          sub="O valor fica definido na proposta, antes de começar. Sem surpresa no meio do projeto."
        />
        <ul className="mt-14 grid gap-4 md:grid-cols-3 lg:gap-6">
          {pacotes.map((p) => (
            <li
              key={p.id}
              className={`flex flex-col border p-6 md:p-5 lg:p-8 ${p.destaque ? "border-ink bg-ink text-paper" : "border-line bg-white"}`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-2xl font-bold tracking-[-0.02em]">{p.nome}</h3>
              </div>
              <p className={`mt-2 leading-relaxed ${p.destaque ? "text-[#c9d1de]" : "text-graphite"}`}>{p.resumo}</p>
              <p className="mt-auto pt-8">
                <span className={`block h-5 font-mono text-sm ${p.destaque ? "text-[#c9d1de]" : "text-stone"}`}>
                  {p.aPartirDe ? "a partir de" : ""}
                </span>
                <span className="text-[34px] font-bold tracking-[-0.03em] lg:text-[40px]">{formatBRL(p.preco)}</span>
              </p>
              <ul className={`mt-6 space-y-3 border-t pt-6 text-[15px] ${p.destaque ? "border-graphite" : "border-line"}`}>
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
                className={`btn mt-8 ${p.destaque ? "btn-primary" : "btn-ghost"}`}
              >
                Pedir {p.nome.toLowerCase()}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-2 border border-line bg-white p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <p className="label">Adicional</p>
            <p className="mt-1 text-xl font-bold">{adicional.nome}</p>
            <p className="mt-1 text-graphite">{adicional.texto}</p>
          </div>
          <p className="text-[32px] font-bold tracking-[-0.03em]">+ {formatBRL(adicional.preco)}</p>
        </div>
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
          <ul className="col-span-12 md:col-span-9 md:col-start-4">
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
