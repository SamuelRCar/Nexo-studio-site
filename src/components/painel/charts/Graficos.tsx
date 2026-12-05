// Gráficos do financeiro em SVG/HTML puro (sem biblioteca). Servidor, sem JavaScript no navegador.
// Cores: recebido = verde (ok), a receber = cobalto, atrasado = vermelho. Nunca só a cor: sempre legenda e valores.
import { brl } from "@/lib/financeiro";

const brlCurto = (v: number) => {
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(1).replace(".", ",")} mi`;
  if (v >= 1000) return `R$ ${(v / 1000).toFixed(v >= 10_000 ? 0 : 1).replace(".", ",").replace(",0", "")} mil`;
  return `R$ ${Math.round(v)}`;
};

/** Teto "redondo" para o eixo: 1, 2, 2,5, 5 ou 10 vezes uma potência de dez. */
function teto(max: number) {
  if (max <= 0) return 100;
  const p = 10 ** Math.floor(Math.log10(max));
  const n = max / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function Legenda({ itens }: { itens: { cor: string; nome: string; tracejado?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-graphite">
      {itens.map((i) => (
        <li key={i.nome} className="flex items-center gap-2">
          <span className={`inline-block h-0.5 w-5 ${i.tracejado ? "border-t-2 border-dashed bg-transparent" : ""} ${i.cor}`} aria-hidden="true" style={i.tracejado ? { borderColor: "currentColor" } : undefined} />
          {i.nome}
        </li>
      ))}
    </ul>
  );
}

type Ponto = { mes: string; rotulo: string; recebido: number; previsto: number };

/** Linha: recebido por mês (sólida) e previsto das cobranças pendentes (pontilhada). */
export function GraficoLinha({ pontos, mesAtual }: { pontos: Ponto[]; mesAtual: string }) {
  const vazio = pontos.every((p) => p.recebido === 0 && p.previsto === 0);
  return (
    <figure>
      <Legenda itens={[{ cor: "bg-ok", nome: "Recebido" }, { cor: "text-cobalt", nome: "Previsto (cobranças pendentes)", tracejado: true }]} />
      {/* duas versões do desenho: o texto do SVG escala com a largura, então cada faixa de tela tem a sua */}
      <LinhaSvg pontos={pontos} mesAtual={mesAtual} W={340} H={230} passo={3} className="mt-3 h-auto w-full sm:hidden" />
      <LinhaSvg pontos={pontos} mesAtual={mesAtual} W={820} H={280} passo={1} className="mt-3 hidden h-auto w-full sm:block" />
      {vazio && <p className="text-sm text-graphite">Ainda não há pagamentos nem cobranças neste período.</p>}
      <Tabela pontos={pontos} />
    </figure>
  );
}

function LinhaSvg({ pontos, mesAtual, W, H, passo, className }: { pontos: Ponto[]; mesAtual: string; W: number; H: number; passo: number; className: string }) {
  const L = 52, R = 14, T = 14, B = 30;
  const max = teto(Math.max(...pontos.flatMap((p) => [p.recebido, p.previsto])));
  const x = (i: number) => L + (i * (W - L - R)) / (pontos.length - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const iAtual = pontos.findIndex((p) => p.mes === mesAtual);
  const real = pontos.slice(0, iAtual + 1).map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.recebido).toFixed(1)}`).join(" ");
  const prev = pontos
    .map((p, i) => ({ p, i }))
    .filter(({ i }) => i >= iAtual)
    .map(({ p, i }, k) => `${k ? "L" : "M"}${x(i).toFixed(1)},${y(p.previsto).toFixed(1)}`)
    .join(" ");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);

  return (
      <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Gráfico de linha: recebido por mês e previsão dos próximos meses">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth="1" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="fill-stone" fontSize="12">{brlCurto(t)}</text>
          </g>
        ))}
        {pontos.map((p, i) =>
          (pontos.length - 1 - i) % passo === 0 ? (
            <text key={p.mes} x={x(i)} y={H - 8} textAnchor="middle" className={p.mes === mesAtual ? "fill-ink font-semibold" : "fill-stone"} fontSize="12">
              {p.rotulo}
            </text>
          ) : null,
        )}
        <line x1={x(iAtual)} x2={x(iAtual)} y1={T} y2={H - B} className="stroke-stone-light" strokeDasharray="2 3" strokeWidth="1" />
        <path d={prev} fill="none" className="stroke-cobalt" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" />
        <path d={real} fill="none" className="stroke-ok" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {pontos.map((p, i) => (
          <g key={p.mes}>
            {i <= iAtual && <circle cx={x(i)} cy={y(p.recebido)} r="3.5" className="fill-ok stroke-paper" strokeWidth="2" />}
            {i >= iAtual && p.previsto > 0 && <circle cx={x(i)} cy={y(p.previsto)} r="3.5" className="fill-cobalt stroke-paper" strokeWidth="2" />}
            <rect x={x(i) - 14} y={T} width="28" height={H - T - B} fill="transparent">
              <title>{`${p.rotulo}: recebido ${brl(p.recebido)}${p.previsto ? ` · previsto ${brl(p.previsto)}` : ""}`}</title>
            </rect>
          </g>
        ))}
      </svg>
  );
}

function Tabela({ pontos }: { pontos: Ponto[] }) {
  return (
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-graphite">Ver os números</summary>
        <table className="mt-2 w-full text-left font-mono text-xs tabular-nums">
          <thead className="text-stone"><tr><th className="py-1 font-normal">Mês</th><th className="py-1 text-right font-normal">Recebido</th><th className="py-1 text-right font-normal">Previsto</th></tr></thead>
          <tbody>
            {pontos.map((p) => (
              <tr key={p.mes} className="border-t border-line"><td className="py-1">{p.rotulo}</td><td className="py-1 text-right">{brl(p.recebido)}</td><td className="py-1 text-right">{p.previsto ? brl(p.previsto) : "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
  );
}

/** Rosca: como estão as cobranças deste mês. */
export function GraficoRosca({ recebido, aReceber, atrasado }: { recebido: number; aReceber: number; atrasado: number }) {
  const itens = [
    { nome: "Recebido", v: recebido, bg: "bg-ok", stroke: "stroke-ok" },
    { nome: "A receber", v: aReceber, bg: "bg-cobalt", stroke: "stroke-cobalt" },
    { nome: "Atrasado", v: atrasado, bg: "bg-alert", stroke: "stroke-alert" },
  ];
  const total = itens.reduce((s, i) => s + i.v, 0);
  let acc = 0;
  return (
    <figure>
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <svg viewBox="0 0 42 42" className="h-44 w-44 shrink-0" role="img" aria-label={`Rosca: total do mês ${brl(total)}`}>
          <circle cx="21" cy="21" r="15.9155" fill="none" className="stroke-line" strokeWidth="6" />
          {total > 0 &&
            itens.map((i) => {
              const frac = (i.v / total) * 100;
              const el = frac > 0 && (
                <circle
                  key={i.nome}
                  cx="21" cy="21" r="15.9155" fill="none"
                  className={i.stroke}
                  strokeWidth="6"
                  strokeDasharray={`${Math.max(frac - (frac < 100 ? 0.8 : 0), 0)} ${100 - Math.max(frac - (frac < 100 ? 0.8 : 0), 0)}`}
                  strokeDashoffset={25 - acc}
                />
              );
              acc += frac;
              return el;
            })}
          <text x="21" y="20" textAnchor="middle" className="fill-stone" fontSize="3.2">Total do mês</text>
          <text x="21" y="25.5" textAnchor="middle" className="fill-ink font-semibold" fontSize="4.4">{brlCurto(total)}</text>
        </svg>
        <ul className="w-full space-y-2">
          {itens.map((i) => (
            <li key={i.nome} className="flex items-center justify-between gap-3 border-b border-line pb-2 text-sm">
              <span className="flex items-center gap-2"><span className={`h-3 w-3 ${i.bg}`} aria-hidden="true" />{i.nome}</span>
              <span className="font-mono tabular-nums">
                {brl(i.v)} <span className="text-stone">{total ? `· ${Math.round((i.v / total) * 100)}%` : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {total === 0 && <p className="mt-2 text-sm text-graphite">Nenhuma cobrança com vencimento ou pagamento neste mês.</p>}
    </figure>
  );
}

/** Barras horizontais: recebido + a receber por grupo. */
export function GraficoBarras({ dados }: { dados: { nome: string; recebido: number; aReceber: number }[] }) {
  const linhas = dados.slice(0, 6);
  const max = Math.max(...linhas.map((d) => d.recebido + d.aReceber), 1);
  if (!linhas.length) return <p className="text-sm text-graphite">Ainda não há cobranças para comparar.</p>;
  return (
    <figure>
      <Legenda itens={[{ cor: "bg-ok", nome: "Recebido" }, { cor: "bg-cobalt", nome: "A receber" }]} />
      <ul className="mt-3 space-y-3">
        {linhas.map((d) => {
          const total = d.recebido + d.aReceber;
          return (
            <li key={d.nome}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-semibold">{d.nome}</span>
                <span className="shrink-0 font-mono tabular-nums">{brl(total)}</span>
              </div>
              <div className="mt-1 flex h-3 gap-0.5" style={{ width: `${Math.max((total / max) * 100, 2)}%` }} role="img" aria-label={`${d.nome}: recebido ${brl(d.recebido)}, a receber ${brl(d.aReceber)}`}>
                {d.recebido > 0 && <span className="h-full rounded-r-[3px] bg-ok first:rounded-l-none" style={{ flexGrow: d.recebido }} />}
                {d.aReceber > 0 && <span className="h-full rounded-r-[3px] bg-cobalt" style={{ flexGrow: d.aReceber }} />}
              </div>
            </li>
          );
        })}
      </ul>
      {dados.length > linhas.length && <p className="mt-3 text-xs text-stone">+ {dados.length - linhas.length} outros fora do gráfico.</p>}
    </figure>
  );
}

type MesCol = { mes: string; receita: number; saidas: number; resultado: number };
const ROT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Colunas: receita líquida x saídas (custos + despesas) em cada mês do ano. */
export function GraficoColunas({ dados, mesAtual }: { dados: MesCol[]; mesAtual: string }) {
  const vazio = dados.every((d) => d.receita === 0 && d.saidas === 0);
  return (
    <figure>
      <Legenda itens={[{ cor: "bg-cobalt", nome: "Receita líquida" }, { cor: "bg-stone-light", nome: "Custos e despesas" }]} />
      <ColunasSvg dados={dados} mesAtual={mesAtual} W={340} H={230} passo={3} className="mt-3 h-auto w-full sm:hidden" />
      <ColunasSvg dados={dados} mesAtual={mesAtual} W={820} H={280} passo={1} className="mt-3 hidden h-auto w-full sm:block" />
      {vazio && <p className="text-sm text-graphite">Ainda não há receitas nem despesas neste ano.</p>}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-graphite">Ver os números</summary>
        <table className="mt-2 w-full text-left font-mono text-xs tabular-nums">
          <thead className="text-stone">
            <tr><th className="py-1 font-normal">Mês</th><th className="py-1 text-right font-normal">Receita</th><th className="py-1 text-right font-normal">Saídas</th><th className="py-1 text-right font-normal">Resultado</th></tr>
          </thead>
          <tbody>
            {dados.map((d) => (
              <tr key={d.mes} className="border-t border-line">
                <td className="py-1">{ROT[Number(d.mes.slice(5, 7)) - 1]}/{d.mes.slice(2, 4)}</td>
                <td className="py-1 text-right">{brl(d.receita)}</td>
                <td className="py-1 text-right">{brl(d.saidas)}</td>
                <td className={`py-1 text-right ${d.resultado < 0 ? "text-alert" : ""}`}>{brl(d.resultado)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function ColunasSvg({ dados, mesAtual, W, H, passo, className }: { dados: MesCol[]; mesAtual: string; W: number; H: number; passo: number; className: string }) {
  const L = 52, R = 10, T = 14, B = 30;
  const max = teto(Math.max(...dados.flatMap((d) => [d.receita, d.saidas])));
  const gw = (W - L - R) / dados.length;
  const bw = Math.min(gw * 0.34, 22);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Gráfico de colunas: receita líquida e custos e despesas por mês">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth="1" />
          <text x={L - 8} y={y(t) + 4} textAnchor="end" className="fill-stone" fontSize="12">{brlCurto(t)}</text>
        </g>
      ))}
      {dados.map((d, i) => {
        const cx = L + gw * i + gw / 2;
        const h = (v: number) => Math.max(v > 0 ? 2 : 0, (v / max) * (H - T - B));
        return (
          <g key={d.mes}>
            <rect x={cx - bw - 1} y={H - B - h(d.receita)} width={bw} height={h(d.receita)} rx="2" className="fill-cobalt" />
            <rect x={cx + 1} y={H - B - h(d.saidas)} width={bw} height={h(d.saidas)} rx="2" className="fill-stone-light" />
            {(dados.length - 1 - i) % passo === 0 && (
              <text x={cx} y={H - 8} textAnchor="middle" className={d.mes === mesAtual ? "fill-ink font-semibold" : "fill-stone"} fontSize="12">
                {ROT[Number(d.mes.slice(5, 7)) - 1]}
              </text>
            )}
            <rect x={cx - gw / 2} y={T} width={gw} height={H - T - B} fill="transparent">
              <title>{`${ROT[Number(d.mes.slice(5, 7)) - 1]}/${d.mes.slice(2, 4)}: receita ${brl(d.receita)} · saídas ${brl(d.saidas)} · resultado ${brl(d.resultado)}`}</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
}
