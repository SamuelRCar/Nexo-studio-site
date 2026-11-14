import Image from "next/image";
import type { Caso } from "@/content/portfolio";
import { SectionHead } from "./SectionHead";

/** Grade estática dos projetos. Usada em /portfolio e no lugar da vitrine fixada quando há movimento reduzido. */
export function Portfolio({ casos }: { casos: Caso[] }) {
  if (casos.length === 0) return null;
  return (
    <section
      id="portfolio"
      className="scroll-mt-20 flex flex-col justify-center py-20 md:py-24"
      aria-labelledby="portfolio-titulo"
    >
      <div className="wrap">
        <SectionHead
          n="02 / Portfólio"
          id="portfolio-titulo"
          title="Projetos entregues"
          sub="Sites para restaurantes, lojas de roupa e escritórios de advocacia, do primeiro rascunho à publicação."
        />
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-reveal style={{ "--d": "160ms" } as React.CSSProperties}>
          {casos.map((c) => {
            const inner = (
              <>
                <div className="frame aspect-[16/10] border border-line bg-white">
                  <Image
                    src={c.imagem}
                    alt={`Site ${c.titulo}, ${c.tipo.toLowerCase()}`}
                    width={c.tamanho?.desktop?.w ?? 1440}
                    height={c.tamanho?.desktop?.h ?? 900}
                    sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                    unoptimized={c.imagem.startsWith("http") || c.imagem.startsWith("/exemplos")}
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
