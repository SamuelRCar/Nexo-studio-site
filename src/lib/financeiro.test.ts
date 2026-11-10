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
