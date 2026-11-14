import { describe, expect, it } from "vitest";
import { preencher, faltando, gatilhoDaSituacao, primeiroNome, zapComTexto } from "./mensagens";

describe("preencher", () => {
  it("troca as variáveis e mantém as sem valor", () => {
    const t = "Oi {nome}, {valor} vence em {vencimento}. Pix: {pix}";
    expect(preencher(t, { nome: "Ana", valor: "R$ 200,00", vencimento: "10/12/2026" })).toBe(
      "Oi Ana, R$ 200,00 vence em 10/12/2026. Pix: {pix}",
    );
  });
  it("não deixa o texto do cliente virar outra variável", () => {
    expect(preencher("{nome}", { nome: "{pix}", pix: "segredo" })).toBe("{pix}");
  });
  it("faltando lista o que não tem valor", () => {
    expect(faltando("{nome} {pix} {pix}", { nome: "Ana" })).toEqual(["pix"]);
  });
});

describe("gatilhoDaSituacao", () => {
  it("escolhe pelo estado da cobrança", () => {
    expect(gatilhoDaSituacao({ tipo: "atrasada", dias: 3 })).toBe("atrasada");
    expect(gatilhoDaSituacao({ tipo: "atrasada", dias: 20 })).toBe("atrasada_firme");
    expect(gatilhoDaSituacao({ tipo: "hoje", dias: 0 })).toBe("hoje");
    expect(gatilhoDaSituacao({ tipo: "a_vencer", dias: 30 })).toBe("em_breve");
    expect(gatilhoDaSituacao({ tipo: "paga" })).toBe("paga");
    expect(gatilhoDaSituacao({ tipo: "cancelada" })).toBeNull();
  });
});

describe("helpers", () => {
  it("primeiroNome", () => {
    expect(primeiroNome("Maria (demo) Souza", "Padaria")).toBe("Maria");
    expect(primeiroNome(null, "Padaria Demo")).toBe("Padaria");
  });
  it("zapComTexto codifica o texto e acrescenta o 55", () => {
    expect(zapComTexto("(38) 99934-0966", "Oi & tudo?")).toBe("https://wa.me/5538999340966?text=Oi%20%26%20tudo%3F");
    expect(zapComTexto(null, "x")).toBe("https://wa.me/?text=x");
  });
});
