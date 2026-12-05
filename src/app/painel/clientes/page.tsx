import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Drawer, Empty, Tag, inputCls, zapLink } from "@/components/painel/ui";
import { ActionForm } from "@/components/painel/ActionForm";
import { ClienteFields } from "@/components/painel/forms";
import { salvarCliente } from "../actions";
import { brl, dataBR, hojeISO, proximaMensalidade } from "@/lib/financeiro";
import { SITUACAO_CLIENTE } from "@/lib/painel/schemas";

export const metadata = { title: "Clientes" };

export default async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db } = await requireMembro();
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);

  let query = db
    .from("clients")
    .select("id, empresa, contato_nome, whatsapp, cidade, situacao, link_site, link_crm, mensalidade_valor, mensalidade_dia, mensalidade_ativa, projects(id, valor, status)")
    .order("empresa");
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(`empresa.ilike.%${safe}%,contato_nome.ilike.%${safe}%,cidade.ilike.%${safe}%`);
  }
  const { data: clientes } = await query;
  const hoje = hojeISO();

  return (
    <div className="space-y-6">
      <PageHeader title="Clientes" sub={`${clientes?.length ?? 0} ${clientes?.length === 1 ? "cliente" : "clientes"}${q ? ` para “${q}”` : ""}`} />

      <Drawer label="Cadastrar cliente">
        <ActionForm action={salvarCliente} submit="Salvar cliente">
          <ClienteFields />
        </ActionForm>
      </Drawer>

      <form className="flex gap-2" role="search">
        <label htmlFor="busca" className="sr-only">Buscar cliente</label>
        <input id="busca" name="q" defaultValue={q} placeholder="Buscar por empresa, contato ou cidade" className={`${inputCls} mt-0 max-w-[420px]`} />
        <button className="btn btn-ghost min-h-11 px-4 text-[15px]">Buscar</button>
      </form>

      {!clientes?.length ? (
        <Empty title={q ? "Nenhum cliente encontrado" : "Nenhum cliente ainda"}>
          {q ? "Tente outro termo." : "Cadastre o primeiro acima ou converta um lead que chegou pelo site."}
        </Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="border-b border-ink font-mono text-xs text-stone">
              <tr>
                <th className="py-2 pr-4 font-normal">Empresa</th>
                <th className="py-2 pr-4 font-normal">Contato</th>
                <th className="py-2 pr-4 font-normal">Cidade</th>
                <th className="py-2 pr-4 font-normal">Situação</th>
                <th className="py-2 pr-4 font-normal">Links</th>
                <th className="py-2 pr-4 font-normal">Próxima mensalidade</th>
                <th className="py-2 pr-4 text-right font-normal">Projetos</th>
                <th className="py-2 text-right font-normal">Valor total</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => {
                const projs = (c.projects ?? []) as { valor: string | null; status: string }[];
                const total = projs.filter((p) => p.status !== "cancelado").reduce((s, p) => s + (Number(p.valor) || 0), 0);
                const zap = zapLink(c.whatsapp);
                return (
                  <tr key={c.id} className="border-b border-line align-top">
                    <td className="py-3 pr-4">
                      <Link href={`/painel/clientes/${c.id}`} className="font-semibold hover:underline">
                        {c.empresa}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-graphite">
                      {c.contato_nome ?? "—"}
                      {zap && (
                        <a href={zap} target="_blank" rel="noopener" className="ml-2 font-mono text-xs text-cobalt hover:underline">
                          WhatsApp
                        </a>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-graphite">{c.cidade ?? "—"}</td>
                    <td className="py-3 pr-4"><Tag tone={c.situacao === "ativo" ? "green" : c.situacao === "prospect" ? "blue" : "muted"}>{SITUACAO_CLIENTE[c.situacao as keyof typeof SITUACAO_CLIENTE]}</Tag></td>
                    <td className="py-3 pr-4 font-mono text-xs">
                      {c.link_site ? <a href={c.link_site} target="_blank" rel="noopener" className="mr-3 text-cobalt hover:underline">Site</a> : null}
                      {c.link_crm ? <a href={c.link_crm} target="_blank" rel="noopener" className="text-cobalt hover:underline">CRM</a> : null}
                      {!c.link_site && !c.link_crm ? <span className="text-stone">—</span> : null}
                    </td>
                    <td className="py-3 pr-4 font-mono text-sm tabular-nums text-graphite">
                      {c.mensalidade_ativa && c.mensalidade_dia ? (
                        <>
                          {dataBR(proximaMensalidade(c.mensalidade_dia, hoje))}
                          <span className="block text-xs text-stone">{brl(c.mensalidade_valor)}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">{projs.length}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{brl(total)}</td>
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
