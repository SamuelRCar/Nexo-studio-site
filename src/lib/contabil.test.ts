import { describe, expect, it } from "vitest";
import { codigoReceita, datasMensais, dreMes, fluxoMes, indicadores, realizadoConta, serieAno, sinalSocio, situacaoOrcamento } from "./contabil";
import type { Cobr, Mov, Pag } from "./contabil";

const pag = (o: Partial<Pag>): Pag => ({
  valor: 0, status: "pendente", vencimento: "2026-11-10", competencia: "2026-11-01", dre_linha: "despesa", account_codigo: "6.1.04", ...o,
});

const cobr: Cobr[] = [
  { valor: 2000, status: "pago", vencimento: "2026-11-05", pago_em: "2026-11-06", tipo: "site" },
  { valor: 500, status: "pendente", vencimento: "2026-11-20", tipo: "sistema" },
  { valor: 80, status: "pago", vencimento: "2026-11-10", pago_em: "2026-11-10", mensalidade: true },
  { valor: 999, status: "cancelado", vencimento: "2026-11-10" },
  { valor: 300, status: "pago", vencimento: "2026-10-05", pago_em: "2026-10-07", tipo: "identidade" },
];
const pags: Pag[] = [
  pag({ valor: 100, dre_linha: "deducao", account_codigo: "4.1.99", status: "pago", pago_em: "2026-11-08" }),
  pag({ valor: 200, dre_linha: "custo", account_codigo: "5.1.01", status: "pago", pago_em: "2026-11-09", cost_center_id: "cc2" }),
  pag({ valor: 300, dre_linha: "despesa", account_codigo: "6.1.04", cost_center_id: "cc4" }),
  pag({ valor: 10, dre_linha: "fin_despesa", account_codigo: "7.1.02", status: "pago", pago_em: "2026-11-12" }),
  pag({ valor: 77, dre_linha: "despesa", status: "cancelado" }),
  pag({ valor: 40, dre_linha: null, account_codigo: "1.2.01", status: "pago", pago_em: "2026-11-03" }),
];
const movs: Mov[] = [
  { data: "2026-11-02", tipo: "aporte", valor: 1000 },
  { data: "2026-11-15", tipo: "prolabore", valor: 400 },
  { data: "2026-10-20", tipo: "distribuicao", valor: 150 },
];

describe("codigoReceita", () => {
  it("classifica pela mensalidade ou pelo tipo do projeto", () => {
    expect(codigoReceita({ mensalidade: true })).toBe("4.1.05");
    expect(codigoReceita({ tipo: "sistema" })).toBe("4.1.02");
    expect(codigoReceita({ tipo: "identidade" })).toBe("4.1.06");
    expect(codigoReceita({ tipo: "landing" })).toBe("4.1.01");
    expect(codigoReceita({})).toBe("4.1.01");
  });
});

describe("dreMes", () => {
  const d = dreMes("2026-11", cobr, pags, movs);
  it("receita bruta por competência (vencimento), sem cancelada", () => {
    expect(d.receitaBruta).toBe(2580);
  });
  it("monta as linhas do DRE", () => {
    expect(d.deducoes).toBe(100);
    expect(d.receitaLiquida).toBe(2480);
    expect(d.custos).toBe(200);
    expect(d.lucroBruto).toBe(2280);
    expect(d.despesas).toBe(300 + 400); // conta a pagar + pró-labore
    expect(d.resultadoOperacional).toBe(1580);
    expect(d.finReceitas).toBe(0);
    expect(d.finDespesas).toBe(10);
    expect(d.resultado).toBe(1570);
    expect(d.margem).toBeCloseTo(1570 / 2480, 6);
  });
  it("conta de balanço (sem linha de DRE) e cancelada ficam fora", () => {
    expect(dreMes("2026-11", [], [pag({ valor: 50, dre_linha: null }), pag({ valor: 9, status: "cancelado" })], []).despesas).toBe(0);
  });
  it("mês sem movimento dá zero e margem 0", () => {
    const z = dreMes("2027-05", cobr, pags, movs);
    expect(z.resultado).toBe(0);
    expect(z.margem).toBe(0);
  });
});

describe("fluxoMes", () => {
  it("usa a data de pagamento e soma sócios no caixa", () => {
    const f = fluxoMes("2026-11", 500, cobr, pags, movs);
    // antes de novembro: +300 (identidade) −150 (distribuição) sobre o saldo inicial de 500
    expect(f.saldoInicial).toBe(650);
    expect(f.entradas).toBe(2000 + 80 + 1000);
    expect(f.saidas).toBe(100 + 200 + 10 + 40 + 400);
    expect(f.saldoFinal).toBe(650 + 3080 - 750);
    expect(f.aReceber).toBe(500);
    expect(f.aPagar).toBe(300);
    expect(f.saldoProjetado).toBe(f.saldoFinal + 500 - 300);
  });
  it("o saldo final de um mês é o inicial do seguinte", () => {
    const nov = fluxoMes("2026-11", 500, cobr, pags, movs);
    expect(fluxoMes("2026-12", 500, cobr, pags, movs).saldoInicial).toBe(nov.saldoFinal);
  });
});

describe("serieAno", () => {
  it("devolve 12 meses", () => {
    const s = serieAno(2026, cobr, pags, movs);
    expect(s).toHaveLength(12);
    expect(s[10].resultado).toBe(1570);
    expect(s[9].receita).toBe(300);
  });
});

describe("indicadores", () => {
  const i = indicadores({
    clientes: [
      { situacao: "ativo", mensalidade_ativa: true, mensalidade_valor: 80 },
      { situacao: "ativo", mensalidade_ativa: true, mensalidade_valor: "120" },
      { situacao: "ativo", mensalidade_ativa: false, mensalidade_valor: 50 },
      { situacao: "inativo", mensalidade_ativa: true, mensalidade_valor: 999 },
      { situacao: "prospect", mensalidade_ativa: false, mensalidade_valor: null },
    ],
    cobr, pag: pags, movs, hoje: "2026-11-25", saldoInicial: 0, metaMrr: 400, reservaMeses: 3,
  });
  it("MRR só de cliente ativo com mensalidade ativa", () => {
    expect(i.mrr).toBe(200);
    expect(i.clientesAtivos).toBe(3);
    expect(i.contratosAtivos).toBe(2);
    expect(i.ticketMedio).toBe(100);
    expect(i.atingimento).toBe(0.5);
  });
  it("a receber, a pagar e inadimplência", () => {
    expect(i.aReceber).toBe(500);
    expect(i.atrasado).toBe(500); // venceu 20/11 e hoje é 25/11
    expect(i.inadimplenciaPct).toBe(1);
    expect(i.aPagar).toBe(300);
    expect(i.aPagarAtrasado).toBe(300);
  });
  it("sem histórico, meses de caixa e ponto de equilíbrio ficam vazios", () => {
    expect(i.mesesDeCaixa).toBeNull();
    expect(i.pontoEquilibrio).toBeNull();
  });
  it("com histórico calcula meses de caixa e ponto de equilíbrio", () => {
    const hist: Pag[] = ["2026-08", "2026-09", "2026-10"].map((m) => pag({ valor: 1000, competencia: `${m}-01`, status: "pago", pago_em: `${m}-10` }));
    const c: Cobr[] = ["2026-08", "2026-09", "2026-10"].map((m) => ({ valor: 3000, status: "pago", vencimento: `${m}-05`, pago_em: `${m}-06` }));
    const x = indicadores({ clientes: [], cobr: c, pag: hist, movs: [], hoje: "2026-11-25", saldoInicial: 0, metaMrr: 0, reservaMeses: 3 });
    expect(x.saldoCaixa).toBe(9000 - 3000);
    expect(x.mesesDeCaixa).toBe(6);
    expect(x.reservaAlvo).toBe(3000);
    expect(x.pontoEquilibrio).toBe(1000); // sem custo variável: o equilíbrio é o custo fixo
    expect(x.atingimento).toBe(0);
  });
});

describe("realizadoConta", () => {
  const receita = { id: "a1", codigo: "4.1.01", dre_linha: "receita" };
  const despesa = { id: "a2", codigo: "6.1.04", dre_linha: "despesa" };
  const prolabore = { id: "a3", codigo: "6.1.06", dre_linha: "despesa" };
  it("receita vem das cobranças classificadas", () => {
    expect(realizadoConta("2026-11", receita, null, cobr, pags, movs)).toBe(2000);
    expect(realizadoConta("2026-11", { ...receita, codigo: "4.1.02" }, null, cobr, pags, movs)).toBe(500);
    expect(realizadoConta("2026-11", receita, "cc1", cobr, pags, movs)).toBe(0);
  });
  it("despesa vem das contas a pagar, com filtro de centro de custo", () => {
    expect(realizadoConta("2026-11", despesa, null, cobr, pags, movs)).toBe(300);
    expect(realizadoConta("2026-11", despesa, "cc4", cobr, pags, movs)).toBe(300);
    expect(realizadoConta("2026-11", despesa, "cc1", cobr, pags, movs)).toBe(0);
  });
  it("pró-labore vem dos movimentos dos sócios", () => {
    expect(realizadoConta("2026-11", prolabore, null, cobr, pags, movs)).toBe(400);
  });
});

describe("situacaoOrcamento", () => {
  it("despesa: estourar é ruim", () => {
    expect(situacaoOrcamento(100, 120, false).tom).toBe("estourou");
    expect(situacaoOrcamento(100, 95, false).tom).toBe("atencao");
    expect(situacaoOrcamento(100, 40, false).tom).toBe("ok");
  });
  it("receita: bater a meta é bom", () => {
    expect(situacaoOrcamento(100, 120, true).tom).toBe("ok");
    expect(situacaoOrcamento(100, 80, true).tom).toBe("atencao");
    expect(situacaoOrcamento(100, 10, true).tom).toBe("baixo");
  });
});

describe("sócios e datas", () => {
  it("sinal no caixa", () => {
    expect(sinalSocio("aporte")).toBe(1);
    expect(sinalSocio("prolabore")).toBe(-1);
    expect(sinalSocio("x")).toBe(0);
  });
  it("datasMensais repete o dia e respeita mês curto", () => {
    expect(datasMensais("2026-01-31", 3)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
    expect(datasMensais("2026-11-10", 2)).toEqual(["2026-11-10", "2026-12-10"]);
  });
});
