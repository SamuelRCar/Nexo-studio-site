import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, Tag } from "@/components/painel/ui";
import { brl, dataBR } from "@/lib/financeiro";
import { TIPOS, STATUS_PROJETO } from "@/lib/painel/schemas";

export const metadata = { title: "Projetos" };

const filtros = [["ativos", "Ativos"], ["entregue", "Entregues"], ["todos", "Todos"]] as const;

export default async function Projetos({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { db } = await requireMembro();
  const f = (await searchParams).f ?? "ativos";

  let q = db
    .from("projects")
    .select("id, titulo, tipo, status, valor, data_fechamento, data_entrega, forma_pagamento, mostrar_no_site, clients(id, empresa)")
    .order("data_entrega", { ascending: true, nullsFirst: false });
  if (f === "ativos") q = q.in("status", ["proposta", "em_andamento", "pausado"]);
  else if (f === "entregue") q = q.eq("status", "entregue");
  const { data } = await q;

  return (
    <div className="space-y-6">
      <PageHeader title="Projetos" sub="Cada serviço prestado, com contrato, entrega e pagamento. Para criar um projeto, abra o cliente." />
      <nav className="flex gap-2" aria-label="Filtro">
        {filtros.map(([k, l]) => (
          <Link
            key={k}
            href={`/painel/projetos?f=${k}`}
            aria-current={f === k ? "page" : undefined}
            className={`inline-flex min-h-9 items-center border px-3 text-sm font-semibold ${f === k ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}
          >
            {l}
          </Link>
        ))}
      </nav>

      {!data?.length ? (
        <Empty title="Nenhum projeto aqui">Abra um cliente e use &ldquo;Novo projeto&rdquo; para registrar o serviço prestado.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="border-b border-ink font-mono text-xs text-stone">
              <tr>
                <th className="py-2 pr-4 font-normal">Projeto</th>
                <th className="py-2 pr-4 font-normal">Serviço</th>
                <th className="py-2 pr-4 font-normal">Fechamento</th>
                <th className="py-2 pr-4 font-normal">Entrega</th>
                <th className="py-2 pr-4 font-normal">Status</th>
                <th className="py-2 text-right font-normal">Valor</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => {
                const cli = p.clients as unknown as { id: string; empresa: string } | null;
                return (
                  <tr key={p.id} className="border-b border-line">
                    <td className="py-3 pr-4">
                      <Link href={`/painel/projetos/${p.id}`} className="font-semibold hover:underline">{p.titulo}</Link>
                      <p className="text-sm text-graphite">{cli?.empresa}</p>
                    </td>
                    <td className="py-3 pr-4 text-graphite">{TIPOS[p.tipo as keyof typeof TIPOS]}</td>
                    <td className="py-3 pr-4 font-mono text-sm tabular-nums">{dataBR(p.data_fechamento)}</td>
                    <td className="py-3 pr-4 font-mono text-sm tabular-nums">{dataBR(p.data_entrega)}</td>
                    <td className="py-3 pr-4">
                      <span className="flex flex-wrap gap-1">
                        <Tag tone={p.status === "entregue" ? "green" : p.status === "cancelado" ? "muted" : "neutral"}>
                          {STATUS_PROJETO[p.status as keyof typeof STATUS_PROJETO]}
                        </Tag>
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
