import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, Tag, inputCls } from "@/components/painel/ui";
import { QuickAction } from "@/components/painel/ActionForm";
import { mudarStatusProjeto } from "../actions";
import { brl, dataBR, diasEntre, hojeISO } from "@/lib/financeiro";
import { TIPOS, STATUS_PROJETO } from "@/lib/painel/schemas";

export const metadata = { title: "Projetos" };

type Proj = {
  id: string; titulo: string; tipo: keyof typeof TIPOS; status: keyof typeof STATUS_PROJETO; valor: string | null;
  data_fechamento: string | null; data_entrega: string | null; forma_pagamento: string | null; mostrar_no_site: boolean;
  clients: { id: string; empresa: string } | null;
  project_tasks: { feito: boolean }[];
};

const COLUNAS = ["proposta", "em_andamento", "pausado", "entregue"] as const;
const ATIVOS = ["proposta", "em_andamento", "pausado"];

function Progresso({ tarefas }: { tarefas: { feito: boolean }[] }) {
  if (!tarefas.length) return null;
  const feitas = tarefas.filter((t) => t.feito).length;
  const pct = Math.round((feitas / tarefas.length) * 100);
  return (
    <div className="mt-2" title={`${feitas} de ${tarefas.length} tarefas`}>
      <div className="h-1.5 bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist de entrega">
        <div className="h-full bg-cobalt" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 font-mono text-[11px] text-stone">{feitas}/{tarefas.length} tarefas</p>
    </div>
  );
}

function Prazo({ p, hoje }: { p: Proj; hoje: string }) {
  if (!p.data_entrega) return <span className="font-mono text-xs text-stone">sem data de entrega</span>;
  const d = diasEntre(hoje, p.data_entrega);
  const aberto = ATIVOS.includes(p.status);
  if (aberto && d < 0) return <Tag tone="muted"><span className="text-alert">Entrega atrasada {-d}d</span></Tag>;
  return (
    <span className="font-mono text-xs text-graphite">
      entrega {dataBR(p.data_entrega)}
      {aberto && d <= 7 && <span className="text-cobalt"> · {d === 0 ? "hoje" : `em ${d}d`}</span>}
    </span>
  );
}

export default async function Projetos({ searchParams }: { searchParams: Promise<{ v?: string; q?: string; s?: string }> }) {
  const { db } = await requireMembro();
  const sp = await searchParams;
  const visao = sp.v === "tabela" ? "tabela" : "quadro";
  const q = (sp.q ?? "").trim().slice(0, 60).toLowerCase();
  const servico = sp.s && sp.s in TIPOS ? sp.s : "";
  const hoje = hojeISO();

  const { data } = await db
    .from("projects")
    .select("id, titulo, tipo, status, valor, data_fechamento, data_entrega, forma_pagamento, mostrar_no_site, clients(id, empresa), project_tasks(feito)")
    .neq("status", "cancelado")
    .order("data_entrega", { ascending: true, nullsFirst: false })
    .returns<Proj[]>();

  const todos = data ?? [];
  const lista = todos.filter(
    (p) => (!servico || p.tipo === servico) && (!q || p.titulo.toLowerCase().includes(q) || (p.clients?.empresa ?? "").toLowerCase().includes(q)),
  );

  const ativos = todos.filter((p) => ATIVOS.includes(p.status));
  const carteira = ativos.reduce((s, p) => s + (Number(p.valor) || 0), 0);
  const em14 = ativos.filter((p) => p.data_entrega && diasEntre(hoje, p.data_entrega) >= 0 && diasEntre(hoje, p.data_entrega) <= 14).length;
  const atrasados = ativos.filter((p) => p.data_entrega && p.data_entrega < hoje).length;

  const qs = (extra: Record<string, string>) => {
    const u = new URLSearchParams();
    const base: Record<string, string> = { v: visao, q: sp.q ?? "", s: servico, ...extra };
    Object.entries(base).forEach(([k, v]) => v && u.set(k, v));
    return `/painel/projetos?${u.toString()}`;
  };

  const pill = (on: boolean) =>
    `inline-flex min-h-9 items-center border px-3 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`;

  return (
    <div className="space-y-6">
      <PageHeader title="Projetos" sub="Cada serviço prestado, do fechamento à entrega. Para criar um projeto, abra o cliente." />

      <dl className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {[
          ["Projetos ativos", String(ativos.length), ""],
          ["Valor em carteira", brl(carteira), ""],
          ["Entregas em 14 dias", String(em14), ""],
          ["Entregas atrasadas", String(atrasados), atrasados ? "text-alert" : ""],
        ].map(([k, v, tone], i) => (
          <div key={k} className={`px-0 py-4 sm:px-5 ${i % 2 ? "border-l border-line" : ""} ${i >= 2 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
            <dt className="text-sm text-graphite">{k}</dt>
            <dd className={`mt-1 font-mono text-[24px] font-medium tabular-nums ${tone}`}>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <nav className="flex gap-2" aria-label="Visão">
          <Link href={qs({ v: "quadro" })} aria-current={visao === "quadro" ? "page" : undefined} className={pill(visao === "quadro")}>Quadro</Link>
          <Link href={qs({ v: "tabela" })} aria-current={visao === "tabela" ? "page" : undefined} className={pill(visao === "tabela")}>Tabela</Link>
        </nav>
        <form className="flex flex-wrap gap-2" role="search">
          <input type="hidden" name="v" value={visao} />
          <label htmlFor="busca" className="sr-only">Buscar projeto</label>
          <input id="busca" name="q" defaultValue={sp.q ?? ""} placeholder="Buscar projeto ou cliente" className={`${inputCls} mt-0 w-[220px]`} />
          <label htmlFor="serv" className="sr-only">Serviço</label>
          <select id="serv" name="s" defaultValue={servico} className={`${inputCls} mt-0 w-[170px]`}>
            <option value="">Todos os serviços</option>
            {Object.entries(TIPOS).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
          <button className="btn btn-ghost min-h-11 px-4 text-[15px]">Filtrar</button>
        </form>
      </div>

      {!lista.length ? (
        <Empty title="Nenhum projeto aqui">Abra um cliente e use &ldquo;Novo projeto&rdquo; para registrar o serviço prestado.</Empty>
      ) : visao === "quadro" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUNAS.map((col) => {
            const itens = lista.filter((p) => p.status === col);
            return (
              <section key={col} aria-label={STATUS_PROJETO[col]} className="min-w-0 bg-paper/60">
                <h2 className="flex items-center justify-between border-b-2 border-ink pb-2 text-sm font-bold">
                  {STATUS_PROJETO[col]}
                  <span className="font-mono text-xs font-normal text-stone">{itens.length}</span>
                </h2>
                <ul className="mt-3 space-y-3">
                  {itens.length === 0 && <li className="border border-dashed border-line px-3 py-6 text-center text-sm text-stone">Vazio</li>}
                  {itens.map((p) => (
                    <li key={p.id} className="border border-line bg-white p-3">
                      <Link href={`/painel/projetos/${p.id}`} className="block break-words font-semibold leading-snug hover:underline">{p.titulo}</Link>
                      <p className="truncate text-sm text-graphite">{p.clients?.empresa}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Tag tone="muted">{TIPOS[p.tipo]}</Tag>
                        {p.mostrar_no_site && <Tag tone="blue">No site</Tag>}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <Prazo p={p} hoje={hoje} />
                        <span className="font-mono text-sm tabular-nums">{brl(p.valor)}</span>
                      </div>
                      <Progresso tarefas={p.project_tasks} />
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-2">
                        {COLUNAS.filter((c) => c !== col).map((c) => (
                          <form key={c} action={mudarStatusProjeto}>
                            <input type="hidden" name="id" value={p.id} />
                            <input type="hidden" name="status" value={c} />
                            <QuickAction label={`→ ${STATUS_PROJETO[c]}`} />
                          </form>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead className="border-b border-ink font-mono text-xs text-stone">
              <tr>
                <th className="py-2 pr-4 font-normal">Projeto</th>
                <th className="py-2 pr-4 font-normal">Serviço</th>
                <th className="py-2 pr-4 font-normal">Fechamento</th>
                <th className="py-2 pr-4 font-normal">Entrega</th>
                <th className="py-2 pr-4 font-normal">Andamento</th>
                <th className="py-2 pr-4 font-normal">Status</th>
                <th className="py-2 text-right font-normal">Valor</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => {
                const feitas = p.project_tasks.filter((t) => t.feito).length;
                return (
                  <tr key={p.id} className="border-b border-line">
                    <td className="py-3 pr-4">
                      <Link href={`/painel/projetos/${p.id}`} className="font-semibold hover:underline">{p.titulo}</Link>
                      <p className="text-sm text-graphite">{p.clients?.empresa}</p>
                    </td>
                    <td className="py-3 pr-4 text-graphite">{TIPOS[p.tipo]}</td>
                    <td className="py-3 pr-4 font-mono text-sm tabular-nums">{dataBR(p.data_fechamento)}</td>
                    <td className="py-3 pr-4"><Prazo p={p} hoje={hoje} /></td>
                    <td className="py-3 pr-4 font-mono text-sm tabular-nums text-graphite">{p.project_tasks.length ? `${feitas}/${p.project_tasks.length}` : "—"}</td>
                    <td className="py-3 pr-4">
                      <span className="flex flex-wrap gap-1">
                        <Tag tone={p.status === "entregue" ? "green" : "neutral"}>{STATUS_PROJETO[p.status]}</Tag>
                        {p.mostrar_no_site && <Tag tone="blue">No site</Tag>}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">{brl(p.valor)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
