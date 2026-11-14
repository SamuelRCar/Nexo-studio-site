import { describe, expect, it } from "vitest";
import { situacaoCobranca, resumoCobrancas, diasEntre } from "./financeiro";

const hoje = "2026-11-09";

describe("diasEntre", () => {
  it("conta dias corridos entre datas ISO", () => {
    expect(diasEntre("2026-11-09", "2026-11-12")).toBe(3);
    expect(diasEntre("2026-11-09", "2026-11-06")).toBe(-3);
  });
});

describe("situacaoCobranca", () => {
  it("pendente com vencimento passado é atrasada", () => {
    expect(situacaoCobranca({ status: "pendente", vencimento: "2026-11-06" }, hoje)).toEqual({ tipo: "atrasada", dias: 3 });
  });
  it("pendente vencendo hoje", () => {
    expect(situacaoCobranca({ status: "pendente", vencimento: hoje }, hoje)).toEqual({ tipo: "hoje", dias: 0 });
  });
  it("pendente nos próximos 7 dias vence em breve", () => {
    expect(situacaoCobranca({ status: "pendente", vencimento: "2026-11-14" }, hoje)).toEqual({ tipo: "em_breve", dias: 5 });
  });
  it("pendente depois de 7 dias está a vencer", () => {
    expect(situacaoCobranca({ status: "pendente", vencimento: "2026-12-01" }, hoje).tipo).toBe("a_vencer");
  });
  it("paga e cancelada ignoram a data", () => {
    expect(situacaoCobranca({ status: "pago", vencimento: "2026-01-01" }, hoje).tipo).toBe("paga");
    expect(situacaoCobranca({ status: "cancelado", vencimento: "2026-01-01" }, hoje).tipo).toBe("cancelada");
  });
});

describe("resumoCobrancas", () => {
  const lista = [
    { status: "pendente", vencimento: "2026-11-01", valor: 500 }, // atrasada
    { status: "pendente", vencimento: "2026-11-20", valor: 1000 }, // a receber no mês
    { status: "pago", vencimento: "2026-11-05", valor: 300, pago_em: "2026-11-05" }, // recebido no mês
    { status: "pago", vencimento: "2026-10-05", valor: 999, pago_em: "2026-10-05" }, // outro mês
    { status: "pendente", vencimento: "2026-12-10", valor: 2000 }, // mês que vem
    { status: "cancelado", vencimento: "2026-11-02", valor: 50 },
  ] as const;

  it("soma atrasado, a receber no mês e recebido no mês", () => {
    const r = resumoCobrancas([...lista], hoje);
    expect(r.atrasado).toBe(500);
    expect(r.qtdAtrasadas).toBe(1);
    expect(r.aReceberMes).toBe(1000);
    expect(r.recebidoMes).toBe(300);
  });

  it("aceita valores vindos do banco como string", () => {
    const r = resumoCobrancas([{ status: "pendente", vencimento: "2026-11-01", valor: "748.50" }], hoje);
    expect(r.atrasado).toBe(748.5);
  });
});

import { parseValor } from "./financeiro";
describe("parseValor", () => {
  it("entende formato brasileiro e ponto decimal", () => {
    expect(parseValor("1.497,50")).toBe(1497.5);
    expect(parseValor("1497,5")).toBe(1497.5);
    expect(parseValor("1497.50")).toBe(1497.5);
    expect(parseValor("1.497")).toBe(1497);
    expect(parseValor("R$ 2.000,00")).toBe(2000);
    expect(parseValor("abc")).toBeNaN();
  });
});

import { vencimentoNoMes, proximaMensalidade, serieMensal, agrupar, somaMes } from "./financeiro";

describe("mensalidade", () => {
  it("dia 31 cai no último dia de mês curto", () => {
    expect(vencimentoNoMes("2026-02", 31)).toBe("2026-02-28");
    expect(vencimentoNoMes("2026-11", 31)).toBe("2026-11-30");
    expect(vencimentoNoMes("2028-02", 30)).toBe("2028-02-29");
  });
  it("próxima data é este mês se ainda não passou, senão o próximo", () => {
    expect(proximaMensalidade(20, "2026-11-09")).toBe("2026-11-20");
    expect(proximaMensalidade(9, "2026-11-09")).toBe("2026-11-09");
    expect(proximaMensalidade(5, "2026-11-09")).toBe("2026-12-05");
    expect(proximaMensalidade(31, "2026-12-31")).toBe("2026-12-31");
    expect(proximaMensalidade(15, "2026-12-20")).toBe("2027-01-15");
  });
});

describe("serieMensal", () => {
  const lista = [
    { status: "pago", vencimento: "2026-09-10", valor: 200, pago_em: "2026-09-12" },
    { status: "pago", vencimento: "2026-11-01", valor: "300", pago_em: "2026-11-02" },
    { status: "pendente", vencimento: "2026-10-05", valor: 100 },
    { status: "pendente", vencimento: "2026-12-10", valor: 50 },
    { status: "cancelado", vencimento: "2026-12-10", valor: 999 },
    { status: "pago", vencimento: "2024-01-01", valor: 7, pago_em: "2024-01-02" },
  ];
  const s = serieMensal(lista, "2026-11-09");
  it("tem 11 meses passados, o atual e 3 futuros", () => {
    expect(s).toHaveLength(15);
    expect(s[0].mes).toBe("2025-12");
    expect(s[11].mes).toBe("2026-11");
    expect(s[14].mes).toBe("2027-02");
  });
  it("soma recebido pelo mês do pagamento e previsto pelo vencimento (atrasada vai para o mês atual)", () => {
    const por = Object.fromEntries(s.map((p) => [p.mes, p]));
    expect(por["2026-09"].recebido).toBe(200);
    expect(por["2026-11"].recebido).toBe(300);
    expect(por["2026-11"].previsto).toBe(100);
    expect(por["2026-12"].previsto).toBe(50);
    expect(s.reduce((t, p) => t + p.recebido + p.previsto, 0)).toBe(650);
  });
  it("somaMes atravessa o ano", () => {
    expect(somaMes("2026-11", 3)).toBe("2027-02");
    expect(somaMes("2026-01", -1)).toBe("2025-12");
  });
});

describe("agrupar", () => {
  it("separa recebido e a receber e ordena pelo total", () => {
    const l = [
      { status: "pago", vencimento: "x", valor: 100, t: "Site" },
      { status: "pendente", vencimento: "x", valor: 50, t: "Site" },
      { status: "pendente", vencimento: "x", valor: 400, t: "Sistema" },
      { status: "cancelado", vencimento: "x", valor: 900, t: "Site" },
    ];
    expect(agrupar(l, (c) => c.t)).toEqual([
      { nome: "Sistema", recebido: 0, aReceber: 400 },
      { nome: "Site", recebido: 100, aReceber: 50 },
    ]);
  });
});
