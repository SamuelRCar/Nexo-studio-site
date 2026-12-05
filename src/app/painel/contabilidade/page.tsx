import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, SituacaoBadge } from "@/components/painel/ui";
import { ContabAbas, Kpi, Barra, Painel, Demonstracao, mesLongo, pct } from "@/components/painel/contab";
import { GraficoColunas } from "@/components/painel/charts/Graficos";
import { carregarContabilidade } from "@/lib/painel/contabil-dados";
import { indicadores, serieAno } from "@/lib/contabil";
import { brl, dataBR, hojeISO, situacaoCobranca } from "@/lib/financeiro";

export const metadata = { title: "Contabilidade" };

export default async function Resumo() {
  const { db } = await requireMembro();
  const hoje = hojeISO();
  const ym = hoje.slice(0, 7);
  const { cobr, pag, pagLinhas, movs, clientes, config } = await carregarContabilidade(db);

  const ind = indicadores({ clientes, cobr, pag, movs, hoje, saldoInicial: config.saldo_inicial, metaMrr: config.meta_mrr, reservaMeses: config.reserva_meses });
  const { dre, fluxo } = ind;
  const ano = serieAno(Number(ym.slice(0, 4)), cobr, pag, movs);

  const em7 = new Date(Date.parse(`${hoje}T12:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const proximas = pagLinhas.filter((p) => p.status === "pendente" && p.vencimento <= em7).sort((a, b) => a.vencimento.localeCompare(b.vencimento)).slice(0, 6);
  const semDados = cobr.length === 0 && pag.length === 0 && movs.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Contabilidade" sub="Resultado, caixa e contas da empresa num só lugar. As receitas vêm das cobranças e as despesas das contas a pagar: nada é digitado duas vezes.">
        <Link href="/painel/contabilidade/pagar" className="btn btn-primary min-h-11 px-5 text-[15px]">
          Lançar conta a pagar
        </Link>
      </PageHeader>
      <ContabAbas ativa="resumo" />

      {semDados && (
        <Empty title="Ainda não há movimento para mostrar">
          Cadastre cobranças dos clientes no Financeiro e as despesas em &ldquo;A pagar&rdquo;. Os números aparecem aqui sozinhos.
        </Empty>
      )}

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <Kpi
          rotulo="Receita recorrente (MRR)"
          valor={brl(ind.mrr)}
          tom="cobalto"
          sub={
            ind.metaMrr > 0 ? (
              <span className="block">
                <span className="mb-1.5 block"><Barra pct={ind.atingimento} rotulo="Meta de MRR" /></span>
                {pct(ind.atingimento)} da meta de {brl(ind.metaMrr)}
              </span>
            ) : (
              <Link href="/painel/contabilidade/cadastros" className="text-cobalt hover:underline">Definir meta em Cadastros</Link>
            )
          }
        />
        <Kpi rotulo="Clientes ativos" valor={String(ind.clientesAtivos)} sub={`${ind.contratosAtivos} com mensalidade · ticket médio ${brl(ind.ticketMedio)}`} />
        <Kpi
          rotulo="A receber"
          valor={brl(ind.aReceber)}
          tom={ind.atrasado > 0 ? "alerta" : "neutro"}
          sub={ind.atrasado > 0 ? `${brl(ind.atrasado)} atrasado · inadimplência ${pct(ind.inadimplenciaPct)}` : "Nada atrasado"}
        />
        <Kpi
          rotulo="A pagar"
          valor={brl(ind.aPagar)}
          tom={ind.aPagarAtrasado > 0 ? "alerta" : "neutro"}
          sub={ind.aPagarAtrasado > 0 ? `${brl(ind.aPagarAtrasado)} em atraso` : "Nada atrasado"}
        />
        <Kpi
          rotulo="Saldo em caixa"
          valor={brl(ind.saldoCaixa)}
          tom={ind.saldoCaixa < 0 ? "alerta" : "neutro"}
          sub={ind.mesesDeCaixa != null ? `Dá para ${ind.mesesDeCaixa.toFixed(1).replace(".", ",")} meses de despesas` : "Cadastre despesas para estimar a reserva"}
        />
        <Kpi
          rotulo="Margem líquida do mês"
          valor={dre.receitaLiquida > 0 ? pct(dre.margem, 1) : "—"}
          tom={dre.resultado < 0 ? "alerta" : dre.resultado > 0 ? "ok" : "neutro"}
          sub={dre.receitaLiquida > 0 ? `Resultado ${brl(dre.resultado)}` : "Sem receita neste mês"}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Painel titulo={`Resultado de ${mesLongo(ym)}`} sub="DRE gerencial por competência.">
          <Demonstracao
            linhas={[
              { rotulo: "Receita líquida", valor: dre.receitaLiquida },
              { rotulo: "(−) Custos dos serviços", valor: dre.custos, recuo: true, sinal: "-" },
              { rotulo: "Lucro bruto", valor: dre.lucroBruto, destaque: true },
              { rotulo: "(−) Despesas operacionais", valor: dre.despesas, recuo: true, sinal: "-" },
              { rotulo: "Resultado do mês", valor: dre.resultado, destaque: true },
            ]}
          />
          <Link href="/painel/contabilidade/resultado" className="link-draw mt-3 inline-block text-sm text-graphite">Ver DRE e fluxo completos</Link>
        </Painel>

        <Painel titulo="Caixa do mês" sub="Só entra o que foi realmente recebido e pago.">
          <Demonstracao
            linhas={[
              { rotulo: "Saldo inicial", valor: fluxo.saldoInicial },
              { rotulo: "(+) Entradas", valor: fluxo.entradas, recuo: true },
              { rotulo: "(−) Saídas", valor: fluxo.saidas, recuo: true, sinal: "-" },
              { rotulo: "Saldo final", valor: fluxo.saldoFinal, destaque: true },
              { rotulo: "Projetado (com a receber e a pagar do mês)", valor: fluxo.saldoProjetado },
            ]}
          />
          {ind.reservaAlvo > 0 && (
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-graphite">Reserva de {config.reserva_meses} meses</span>
                <span className="font-mono tabular-nums">{brl(Math.max(0, ind.saldoCaixa))} de {brl(ind.reservaAlvo)}</span>
              </div>
              <Barra pct={ind.reservaAlvo > 0 ? Math.max(0, ind.saldoCaixa) / ind.reservaAlvo : 0} tom="ok" rotulo="Reserva de caixa" />
            </div>
          )}
        </Painel>
      </div>

      <Painel titulo={`Receita e despesas em ${ym.slice(0, 4)}`} sub="Mês a mês, por competência.">
        <GraficoColunas dados={ano} mesAtual={ym} />
      </Painel>

      <Painel titulo="Contas a pagar nos próximos 7 dias" sub="Inclui o que já venceu e ainda não foi pago.">
        {proximas.length === 0 ? (
          <p className="text-graphite">Nenhuma conta a pagar nos próximos dias.</p>
        ) : (
          <ul>
            {proximas.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.fornecedor}</p>
                  <p className="truncate text-sm text-graphite">{p.accounts?.nome}{p.descricao ? ` · ${p.descricao}` : ""}</p>
                </div>
                <span className="font-mono text-xs text-stone">{dataBR(p.vencimento)}</span>
                <span className="w-28 text-right font-mono tabular-nums">{brl(p.valor)}</span>
                <SituacaoBadge s={situacaoCobranca(p, hoje)} />
              </li>
            ))}
          </ul>
        )}
        <Link href="/painel/contabilidade/pagar" className="link-draw mt-3 inline-block text-sm text-graphite">Abrir contas a pagar</Link>
      </Painel>
    </div>
  );
}
