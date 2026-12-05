// Peças compartilhadas das telas de Contabilidade.
import Link from "next/link";
import { somaMes } from "@/lib/financeiro";

const abas = [
  { id: "resumo", label: "Resumo", href: "/painel/contabilidade" },
  { id: "resultado", label: "Resultado", href: "/painel/contabilidade/resultado" },
  { id: "pagar", label: "A pagar", href: "/painel/contabilidade/pagar" },
  { id: "receber", label: "A receber", href: "/painel/financeiro" },
  { id: "orcamento", label: "Orçamento", href: "/painel/contabilidade/orcamento" },
  { id: "socios", label: "Sócios", href: "/painel/contabilidade/socios" },
  { id: "cadastros", label: "Cadastros", href: "/painel/contabilidade/cadastros" },
] as const;

export type AbaContab = (typeof abas)[number]["id"];

export function ContabAbas({ ativa }: { ativa: AbaContab }) {
  return (
    <nav className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0" aria-label="Seções da contabilidade">
      <ul className="flex w-max gap-1 border-b border-line">
        {abas.map((a) => (
          <li key={a.id}>
            <Link
              href={a.href}
              aria-current={a.id === ativa ? "page" : undefined}
              className={`-mb-px flex min-h-11 items-center border-b-2 px-3.5 text-[15px] font-semibold transition-colors ${a.id === ativa ? "border-cobalt text-ink" : "border-transparent text-graphite hover:text-ink"}`}
            >
              {a.label}
              {a.id === "receber" && <span className="ml-1.5 font-mono text-xs font-normal text-stone" aria-hidden="true">↗</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const mesLongo = (ym: string) =>
  new Date(`${ym}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Aceita só "AAAA-MM"; qualquer outra coisa vira o mês atual. */
export const mesValido = (s: string | undefined, hoje: string) => (s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s) ? s : hoje.slice(0, 7));

/** Navegação por mês: ◀ novembro de 2026 ▶  (e "Este mês"). */
export function MesNav({ base, mes, hoje }: { base: string; mes: string; hoje: string }) {
  const atual = hoje.slice(0, 7);
  const btn = "inline-flex h-11 w-11 items-center justify-center border border-line bg-white text-lg hover:border-ink";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`${base}?mes=${somaMes(mes, -1)}`} className={btn} aria-label="Mês anterior">
        ←
      </Link>
      <p className="min-w-[10.5rem] text-center text-lg font-bold capitalize tracking-[-0.01em]" aria-live="polite">
        {mesLongo(mes)}
      </p>
      <Link href={`${base}?mes=${somaMes(mes, 1)}`} className={btn} aria-label="Próximo mês">
        →
      </Link>
      {mes !== atual && (
        <Link href={base} className="ml-1 text-sm font-semibold text-cobalt hover:underline">
          Ir para este mês
        </Link>
      )}
    </div>
  );
}

const tons = { neutro: "text-ink", ok: "text-ok", alerta: "text-alert", cobalto: "text-cobalt" } as const;

export function Kpi({ rotulo, valor, sub, tom = "neutro" }: { rotulo: string; valor: string; sub?: React.ReactNode; tom?: keyof typeof tons }) {
  return (
    <div className="border border-line bg-white p-4">
      <p className="text-sm text-graphite">{rotulo}</p>
      <p className={`mt-1.5 break-words font-mono text-[24px] font-medium leading-tight tabular-nums ${tons[tom]}`}>{valor}</p>
      {sub && <p className="mt-1 text-[13px] leading-snug text-stone">{sub}</p>}
    </div>
  );
}

export function Barra({ pct, tom = "cobalto", rotulo }: { pct: number; tom?: "cobalto" | "ok" | "alerta" | "atencao"; rotulo: string }) {
  const cor = { cobalto: "bg-cobalt", ok: "bg-ok", alerta: "bg-alert", atencao: "bg-ink" }[tom];
  const v = Math.max(0, Math.min(100, pct * 100));
  return (
    <div className="h-2 bg-line" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)}>
      <div className={`h-full ${cor}`} style={{ width: `${v}%` }} />
    </div>
  );
}

export const pct = (v: number, casas = 0) => `${(v * 100).toFixed(casas).replace(".", ",")}%`;

/** Cartão de seção com título. */
export function Painel({ titulo, sub, children, className = "" }: { titulo: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-line bg-white p-4 md:p-5 ${className}`}>
      <h2 className="text-lg font-bold tracking-[-0.01em]">{titulo}</h2>
      {sub && <p className="mt-0.5 text-sm text-graphite">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Linhas de uma demonstração (DRE, fluxo): rótulo, valor e, opcionalmente, % da receita. */
export type LinhaDemo = { rotulo: string; valor: number; destaque?: boolean; recuo?: boolean; sinal?: "-" | "+"; pct?: number };

/** Tabela de demonstração (DRE, fluxo de caixa). Totais em destaque, valores negativos em vermelho. */
export function Demonstracao({ linhas, comPct = false }: { linhas: LinhaDemo[]; comPct?: boolean }) {
  return (
    <table className="w-full text-[15px]">
      <tbody>
        {linhas.map((l) => (
          <tr key={l.rotulo} className={l.destaque ? "border-t border-ink font-bold" : "border-t border-line"}>
            <td className={`py-2.5 pr-3 ${l.recuo ? "pl-4 text-graphite" : ""}`}>{l.rotulo}</td>
            <td className={`py-2.5 text-right font-mono tabular-nums ${l.valor < 0 ? "text-alert" : ""}`}>{brlSinal(l.valor, l.sinal)}</td>
            {comPct && <td className="w-16 py-2.5 pl-3 text-right font-mono text-xs tabular-nums text-stone">{l.pct != null ? pct(l.pct, 1) : ""}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const fmt = (v: number) => Math.abs(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function brlSinal(v: number, sinal?: "-" | "+") {
  const base = fmt(v);
  if (v < 0) return `−${base}`;
  return sinal === "-" && v > 0 ? `−${base}` : base;
}
