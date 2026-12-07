import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty } from "@/components/painel/ui";
import { ContabAbas, MesNav, Painel, Demonstracao, Barra, mesValido, pct } from "@/components/painel/contab";
import { carregarContabilidade } from "@/lib/painel/contabil-dados";
import { codigoReceita, dreMes, fluxoMes } from "@/lib/contabil";
import { brl, hojeISO } from "@/lib/financeiro";

export const metadata = { title: "Resultado" };

type Item = { nome: string; valor: number };

function Quebra({ itens, vazio }: { itens: Item[]; vazio: string }) {
  const total = itens.reduce((s, i) => s + i.valor, 0);
  if (!itens.length) return <p className="text-graphite">{vazio}</p>;
  return (
    <ul className="space-y-3">
      {itens.map((i) => (
        <li key={i.nome}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">{i.nome}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {brl(i.valor)} <span className="text-stone">· {pct(total ? i.valor / total : 0)}</span>
            </span>
          </div>
          <div className="mt-1"><Barra pct={total ? i.valor / total : 0} rotulo={i.nome} /></div>
        </li>
      ))}
    </ul>
  );
}

const agrupa = (xs: { chave: string; valor: number }[]): Item[] => {
  const m = new Map<string, number>();
  xs.forEach((x) => m.set(x.chave, (m.get(x.chave) ?? 0) + x.valor));
  return [...m.entries()].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);
};

export default async function Resultado({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { db } = await requireMembro();
  const hoje = hojeISO();
  const ym = mesValido((await searchParams).mes, hoje);
  const [{ cobr, pag, pagLinhas, movs, config }, { data: contas }] = await Promise.all([
    carregarContabilidade(db),
    db.from("accounts").select("codigo, nome"),
  ]);
  const nomeConta = new Map((contas ?? []).map((c) => [c.codigo as string, c.nome as string]));

  const dre = dreMes(ym, cobr, pag, movs);
  const f = fluxoMes(ym, config.saldo_inicial, cobr, pag, movs);
  const rl = dre.receitaLiquida;
  const p = (v: number) => (rl > 0 ? v / rl : undefined);

  const receitaPorConta = agrupa(
    cobr.filter((c) => c.status !== "cancelado" && c.vencimento.startsWith(ym)).map((c) => ({ chave: nomeConta.get(codigoReceita(c)) ?? codigoReceita(c), valor: Number(c.valor) || 0 })),
  );
  const doMes = pagLinhas.filter((x) => x.status !== "cancelado" && x.competencia.startsWith(ym) && x.accounts?.dre_linha);
  const despesaPorConta = agrupa(doMes.map((x) => ({ chave: x.accounts!.nome, valor: Number(x.valor) || 0 })));
  const despesaPorCentro = agrupa(doMes.map((x) => ({ chave: x.cost_centers?.nome ?? "Sem centro de custo", valor: Number(x.valor) || 0 })));

  const vazio = dre.receitaBruta === 0 && doMes.length === 0 && f.entradas === 0 && f.saidas === 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Resultado" sub="DRE gerencial (por competência) e fluxo de caixa (pelo que foi pago e recebido) do mês." />
      <ContabAbas ativa="resultado" />
      <MesNav base="/painel/contabilidade/resultado" mes={ym} hoje={hoje} />

      {vazio && <Empty title="Sem movimento neste mês">Use as setas para ver outro mês ou lance cobranças e contas a pagar.</Empty>}

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Painel titulo="DRE gerencial" sub="Receitas e despesas no mês a que pertencem. A coluna da direita é o percentual da receita líquida.">
          <Demonstracao
            comPct
            linhas={[
              { rotulo: "Receita bruta", valor: dre.receitaBruta },
              { rotulo: "(−) Deduções e tributos", valor: dre.deducoes, recuo: true, sinal: "-", pct: p(dre.deducoes) },
              { rotulo: "Receita líquida", valor: rl, destaque: true, pct: rl > 0 ? 1 : undefined },
              { rotulo: "(−) Custos dos serviços", valor: dre.custos, recuo: true, sinal: "-", pct: p(dre.custos) },
              { rotulo: "Lucro bruto", valor: dre.lucroBruto, destaque: true, pct: p(dre.lucroBruto) },
              { rotulo: "(−) Despesas operacionais", valor: dre.despesas, recuo: true, sinal: "-", pct: p(dre.despesas) },
              { rotulo: "Resultado operacional", valor: dre.resultadoOperacional, destaque: true, pct: p(dre.resultadoOperacional) },
              { rotulo: "(+) Receitas financeiras", valor: dre.finReceitas, recuo: true },
              { rotulo: "(−) Despesas financeiras", valor: dre.finDespesas, recuo: true, sinal: "-" },
              { rotulo: "Resultado do mês", valor: dre.resultado, destaque: true, pct: p(dre.resultado) },
            ]}
          />
          <p className="mt-3 text-sm text-graphite">
            Margem líquida: <strong className="font-mono">{rl > 0 ? pct(dre.margem, 1) : "—"}</strong>
          </p>
        </Painel>

        <Painel titulo="Fluxo de caixa" sub="Só conta o dinheiro que realmente entrou e saiu no mês, incluindo aportes e retiradas dos sócios.">
          <Demonstracao
            linhas={[
              { rotulo: "Saldo inicial", valor: f.saldoInicial },
              { rotulo: "(+) Entradas recebidas", valor: f.entradas, recuo: true },
              { rotulo: "(−) Saídas pagas", valor: f.saidas, recuo: true, sinal: "-" },
              { rotulo: "Geração líquida de caixa", valor: f.geracao, destaque: true },
              { rotulo: "Saldo final", valor: f.saldoFinal, destaque: true },
              { rotulo: "(+) A receber ainda no mês", valor: f.aReceber, recuo: true },
              { rotulo: "(−) A pagar ainda no mês", valor: f.aPagar, recuo: true, sinal: "-" },
              { rotulo: "Saldo projetado", valor: f.saldoProjetado, destaque: true },
            ]}
          />
        </Painel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <Painel titulo="Receita por serviço">
          <Quebra itens={receitaPorConta} vazio="Nenhuma receita neste mês." />
        </Painel>
        <Painel titulo="Despesas por conta">
          <Quebra itens={despesaPorConta} vazio="Nenhuma despesa neste mês." />
        </Painel>
        <Painel titulo="Despesas por centro de custo">
          <Quebra itens={despesaPorCentro} vazio="Nenhuma despesa neste mês." />
        </Painel>
      </div>
    </div>
  );
}
