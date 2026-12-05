// Contabilidade gerencial. Funções puras: recebem linhas do banco e devolvem números.
//
// Nada é digitado duas vezes:
//   receitas  → cobranças (charges), na competência = mês do vencimento
//   despesas  → contas a pagar (payables), na competência informada
//   sócios    → movimentações (partner_moves): aporte/empréstimo entram no caixa; pró-labore também é despesa
// Datas em "AAAA-MM-DD"; meses em "AAAA-MM".

import { somaMes } from "./financeiro";

export type Cobr = {
  valor: number | string;
  status: string;
  vencimento: string;
  pago_em?: string | null;
  /** tipo do projeto (landing, site, sistema, identidade) */
  tipo?: string | null;
  mensalidade?: boolean;
};
export type Pag = {
  valor: number | string;
  status: string;
  vencimento: string;
  pago_em?: string | null;
  competencia: string;
  dre_linha: string | null;
  account_codigo: string;
  cost_center_id?: string | null;
};
export type Mov = { data: string; tipo: string; valor: number | string };

const n = (v: number | string | null | undefined) => Number(v) || 0;
const mes = (iso: string) => iso.slice(0, 7);
const soma = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0);

export const TIPOS_SOCIO = {
  aporte: "Aporte de capital",
  emprestimo: "Empréstimo à empresa",
  devolucao: "Devolução de empréstimo",
  prolabore: "Pró-labore",
  distribuicao: "Distribuição de lucros",
  reembolso: "Reembolso",
} as const;
const ENTRADA_SOCIO = ["aporte", "emprestimo"];
const SAIDA_SOCIO = ["devolucao", "prolabore", "distribuicao", "reembolso"];
export const CONTA_PROLABORE = "6.1.06";

/** Em que conta do plano cai a receita de uma cobrança. */
export function codigoReceita(c: { tipo?: string | null; mensalidade?: boolean }) {
  if (c.mensalidade) return "4.1.05"; // suporte/serviços recorrentes
  switch (c.tipo) {
    case "sistema": return "4.1.02";
    case "identidade": return "4.1.06"; // design/conteúdo
    default: return "4.1.01"; // sites e landing pages
  }
}

const valida = (s: string) => s !== "cancelado";

// DRE ------------------------------------------------------------------------------------------

export function dreMes(ym: string, cobr: Cobr[], pag: Pag[], movs: Mov[]) {
  const receitaBruta = soma(cobr.filter((c) => valida(c.status) && mes(c.vencimento) === ym), (c) => n(c.valor));
  const doMes = pag.filter((p) => valida(p.status) && mes(p.competencia) === ym);
  const linha = (l: string) => soma(doMes.filter((p) => p.dre_linha === l), (p) => n(p.valor));
  const prolabore = soma(movs.filter((m) => m.tipo === "prolabore" && mes(m.data) === ym), (m) => n(m.valor));

  const deducoes = linha("deducao");
  const custos = linha("custo");
  const despesas = linha("despesa") + prolabore;
  const finReceitas = linha("fin_receita");
  const finDespesas = linha("fin_despesa");

  const receitaLiquida = receitaBruta - deducoes;
  const lucroBruto = receitaLiquida - custos;
  const resultadoOperacional = lucroBruto - despesas;
  const resultado = resultadoOperacional + finReceitas - finDespesas;
  const margem = receitaLiquida > 0 ? resultado / receitaLiquida : 0;
  return { receitaBruta, deducoes, receitaLiquida, custos, lucroBruto, despesas, resultadoOperacional, finReceitas, finDespesas, resultado, margem };
}

/** Receita líquida e resultado dos 12 meses de um ano. */
export function serieAno(ano: number, cobr: Cobr[], pag: Pag[], movs: Mov[]) {
  return Array.from({ length: 12 }, (_, i) => {
    const ym = `${ano}-${String(i + 1).padStart(2, "0")}`;
    const d = dreMes(ym, cobr, pag, movs);
    return { mes: ym, receita: d.receitaLiquida, saidas: d.custos + d.despesas + d.finDespesas, resultado: d.resultado };
  });
}

// Fluxo de caixa ------------------------------------------------------------------------------

/** Entradas e saídas EFETIVAS (data de pagamento) de um intervalo. `ate` é exclusivo. */
function movimento(de: string | null, ate: string, cobr: Cobr[], pag: Pag[], movs: Mov[]) {
  const dentro = (d?: string | null) => !!d && (de === null || d >= de) && d < ate;
  const entradas =
    soma(cobr.filter((c) => c.status === "pago" && dentro(c.pago_em)), (c) => n(c.valor)) +
    soma(movs.filter((m) => ENTRADA_SOCIO.includes(m.tipo) && dentro(m.data)), (m) => n(m.valor));
  const saidas =
    soma(pag.filter((p) => p.status === "pago" && dentro(p.pago_em)), (p) => n(p.valor)) +
    soma(movs.filter((m) => SAIDA_SOCIO.includes(m.tipo) && dentro(m.data)), (m) => n(m.valor));
  return { entradas, saidas };
}

export function fluxoMes(ym: string, saldoInicialConfig: number, cobr: Cobr[], pag: Pag[], movs: Mov[]) {
  const inicio = `${ym}-01`;
  const fim = `${somaMes(ym, 1)}-01`;
  const antes = movimento(null, inicio, cobr, pag, movs);
  const saldoInicial = saldoInicialConfig + antes.entradas - antes.saidas;
  const { entradas, saidas } = movimento(inicio, fim, cobr, pag, movs);
  const saldoFinal = saldoInicial + entradas - saidas;
  const aReceber = soma(cobr.filter((c) => c.status === "pendente" && mes(c.vencimento) === ym), (c) => n(c.valor));
  const aPagar = soma(pag.filter((p) => p.status === "pendente" && mes(p.vencimento) === ym), (p) => n(p.valor));
  return { saldoInicial, entradas, saidas, geracao: entradas - saidas, saldoFinal, aReceber, aPagar, saldoProjetado: saldoFinal + aReceber - aPagar };
}

// Indicadores -----------------------------------------------------------------------------------

export type CliInd = { situacao: string; mensalidade_ativa: boolean; mensalidade_valor: number | string | null };

export function indicadores(p: {
  clientes: CliInd[];
  cobr: Cobr[];
  pag: Pag[];
  movs: Mov[];
  hoje: string;
  saldoInicial: number;
  metaMrr: number;
  reservaMeses: number;
}) {
  const ym = mes(p.hoje);
  const comMensalidade = p.clientes.filter((c) => c.situacao === "ativo" && c.mensalidade_ativa && n(c.mensalidade_valor) > 0);
  const mrr = soma(comMensalidade, (c) => n(c.mensalidade_valor));
  const clientesAtivos = p.clientes.filter((c) => c.situacao === "ativo").length;
  const contratosAtivos = comMensalidade.length;

  const pendentes = p.cobr.filter((c) => c.status === "pendente");
  const aReceber = soma(pendentes, (c) => n(c.valor));
  const atrasado = soma(pendentes.filter((c) => c.vencimento < p.hoje), (c) => n(c.valor));
  const aPagar = soma(p.pag.filter((x) => x.status === "pendente"), (x) => n(x.valor));
  const aPagarAtrasado = soma(p.pag.filter((x) => x.status === "pendente" && x.vencimento < p.hoje), (x) => n(x.valor));

  const dre = dreMes(ym, p.cobr, p.pag, p.movs);
  const fluxo = fluxoMes(ym, p.saldoInicial, p.cobr, p.pag, p.movs);

  // média dos 3 meses anteriores (sem o mês corrente, ainda incompleto)
  const anteriores = [1, 2, 3].map((i) => dreMes(somaMes(ym, -i), p.cobr, p.pag, p.movs));
  const media = (f: (d: (typeof anteriores)[number]) => number) => soma(anteriores, f) / 3;
  const despesaMedia = media((d) => d.custos + d.despesas + d.finDespesas);
  const custoFixoMedio = media((d) => d.despesas);
  const receitaMedia = media((d) => d.receitaBruta);
  const variavelPct = receitaMedia > 0 ? media((d) => d.custos + d.deducoes) / receitaMedia : 0;
  const margemContribuicao = 1 - variavelPct;

  return {
    mrr,
    clientesAtivos,
    contratosAtivos,
    aReceber,
    aPagar,
    atrasado,
    aPagarAtrasado,
    inadimplenciaPct: aReceber > 0 ? atrasado / aReceber : 0,
    ticketMedio: contratosAtivos > 0 ? mrr / contratosAtivos : 0,
    margem: dre.margem,
    metaMrr: p.metaMrr,
    atingimento: p.metaMrr > 0 ? mrr / p.metaMrr : 0,
    saldoCaixa: fluxo.saldoFinal,
    mesesDeCaixa: despesaMedia > 0 ? fluxo.saldoFinal / despesaMedia : null,
    reservaAlvo: despesaMedia * p.reservaMeses,
    pontoEquilibrio: margemContribuicao > 0 && custoFixoMedio > 0 ? custoFixoMedio / margemContribuicao : null,
    dre,
    fluxo,
  };
}

// Orçamento x realizado ---------------------------------------------------------------------------

export type ContaRef = { id: string; codigo: string; dre_linha: string | null };

/** Quanto foi realizado numa conta (e, opcionalmente, num centro de custo) em um mês. */
export function realizadoConta(ym: string, conta: ContaRef, centroId: string | null, cobr: Cobr[], pag: Pag[], movs: Mov[]) {
  if (conta.dre_linha === "receita") {
    if (centroId) return 0; // receita não tem centro de custo
    return soma(
      cobr.filter((c) => valida(c.status) && mes(c.vencimento) === ym && codigoReceita(c) === conta.codigo),
      (c) => n(c.valor),
    );
  }
  const despesas = soma(
    pag.filter((p) => valida(p.status) && mes(p.competencia) === ym && p.account_codigo === conta.codigo && (!centroId || p.cost_center_id === centroId)),
    (p) => n(p.valor),
  );
  const prolabore =
    conta.codigo === CONTA_PROLABORE && !centroId
      ? soma(movs.filter((m) => m.tipo === "prolabore" && mes(m.data) === ym), (m) => n(m.valor))
      : 0;
  return despesas + prolabore;
}

/** Situação de uma meta: para receita, passar da meta é bom; para despesa, é ruim. */
export function situacaoOrcamento(orcado: number, realizado: number, receita: boolean) {
  const pct = orcado > 0 ? realizado / orcado : realizado > 0 ? Infinity : 0;
  if (receita) return { pct, tom: pct >= 1 ? "ok" : pct >= 0.7 ? "atencao" : "baixo" } as const;
  return { pct, tom: pct > 1 ? "estourou" : pct >= 0.9 ? "atencao" : "ok" } as const;
}

// Sócios -------------------------------------------------------------------------------------------------

/** Quanto cada tipo de movimentação pesa no caixa: + entra, − sai. */
export function sinalSocio(tipo: string) {
  return ENTRADA_SOCIO.includes(tipo) ? 1 : SAIDA_SOCIO.includes(tipo) ? -1 : 0;
}

/** Repete uma data mensalmente. Dia 31 em mês curto cai no último dia. */
export function datasMensais(primeira: string, vezes: number) {
  const d = Number(primeira.slice(8, 10));
  return Array.from({ length: vezes }, (_, i) => {
    const ym = somaMes(mes(primeira), i);
    const ultimo = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
    return `${ym}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
  });
}
