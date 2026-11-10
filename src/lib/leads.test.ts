import { describe, expect, it } from "vitest";
import { parseLead, normalizarWhatsapp } from "./leads";

const base = {
  nome: "Ana Souza",
  whatsapp: "(38) 99999-1234",
  tipo: "landing",
  mensagem: "",
  empresa_site: "", // honeypot
  iniciado_em: String(Date.now() - 10_000),
};

describe("normalizarWhatsapp", () => {
  it("mantém só dígitos e adiciona 55", () => {
    expect(normalizarWhatsapp("(38) 99999-1234")).toBe("5538999991234");
  });
  it("não duplica o 55", () => {
    expect(normalizarWhatsapp("+55 38 99999-1234")).toBe("5538999991234");
  });
  it("rejeita número curto", () => {
    expect(normalizarWhatsapp("9999")).toBeNull();
  });
});

describe("parseLead", () => {
  it("aceita um lead válido e normaliza o número", () => {
    const r = parseLead(base);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lead.whatsapp).toBe("5538999991234");
  });

  it("exige nome com pelo menos 2 letras", () => {
    const r = parseLead({ ...base, nome: "A" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.nome).toBeTruthy();
  });

  it("aponta erro no WhatsApp inválido", () => {
    const r = parseLead({ ...base, whatsapp: "123" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.whatsapp).toBeTruthy();
  });

  it("rejeita tipo fora da lista", () => {
    const r = parseLead({ ...base, tipo: "hack" });
    expect(r.ok).toBe(false);
  });

  it("marca como spam quando o honeypot vem preenchido", () => {
    const r = parseLead({ ...base, empresa_site: "http://spam" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.spam).toBe(true);
  });

  it("marca como spam quando enviado rápido demais (< 3s)", () => {
    const r = parseLead({ ...base, iniciado_em: String(Date.now() - 500) });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.spam).toBe(true);
  });

  it("corta mensagem acima de 1000 caracteres", () => {
    const r = parseLead({ ...base, mensagem: "x".repeat(1200) });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.mensagem).toBeTruthy();
  });
});
