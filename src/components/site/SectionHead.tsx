/** Cabeçalho de seção: rótulo numerado em mono + título (sobe com máscara) + subtítulo. */
export function SectionHead({ n, title, sub, id }: { n: string; title: string; sub?: string; id: string }) {
  return (
    <header className="grid grid-cols-12 gap-x-6 gap-y-3 border-t border-ink pt-6">
      <p className="label col-span-12 md:col-span-3" data-reveal>
        {n}
      </p>
      <div className="col-span-12 md:col-span-9">
        <h2
          id={id}
          data-reveal="mask"
          className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[48px]"
        >
          <span>{title}</span>
        </h2>
        {sub && (
          <p
            data-reveal
            style={{ "--d": "110ms" } as React.CSSProperties}
            className="mt-4 max-w-[560px] text-lg leading-relaxed text-graphite"
          >
            {sub}
          </p>
        )}
      </div>
    </header>
  );
}
