import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, Tag, zapLink } from "@/components/painel/ui";
import { QuickAction } from "@/components/painel/ActionForm";
import { mudarStatusLead, converterLead, excluirLead } from "../actions";
import { dataBR } from "@/lib/financeiro";
import { STATUS_LEAD } from "@/lib/painel/schemas";
import { TIPOS_PROJETO } from "@/lib/leads";
import { LeadStatusSelect } from "./LeadStatusSelect";

export const metadata = { title: "Leads" };

export default async function Leads() {
  const { db } = await requireMembro();
  const { data } = await db.from("leads").select("*").order("created_at", { ascending: false }).limit(200);

  return (
    <div className="space-y-6">
      <PageHeader title="Leads" sub="Pedidos de orçamento que chegaram pelo formulário do site." />
      {!data?.length ? (
        <Empty title="Nenhum pedido ainda">Quando alguém enviar o formulário do site, o pedido aparece aqui com o WhatsApp para responder.</Empty>
      ) : (
        <ul>
          {data.map((l) => {
            const zap = zapLink(l.whatsapp);
            return (
              <li key={l.id} className="border-b border-line py-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{l.nome}</p>
                    <p className="font-mono text-xs text-stone">
                      {dataBR(l.created_at)} · +{l.whatsapp}
                    </p>
                  </div>
                  <Tag tone="blue">{TIPOS_PROJETO[l.tipo as keyof typeof TIPOS_PROJETO] ?? l.tipo}</Tag>
                  <LeadStatusSelect id={l.id} status={l.status} action={mudarStatusLead} options={STATUS_LEAD} />
                </div>
                {l.mensagem && <p className="mt-2 max-w-[720px] text-graphite">&ldquo;{l.mensagem}&rdquo;</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {zap && (
                    <a
                      href={`${zap}?text=${encodeURIComponent(`Olá, ${l.nome.split(" ")[0]}! Aqui é da NEXO, recebemos seu pedido pelo site.`)}`}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex min-h-9 items-center bg-cobalt px-3 text-sm font-semibold text-white hover:bg-cobalt-deep"
                    >
                      Responder no WhatsApp
                    </a>
                  )}
                  {l.client_id ? (
                    <Link href={`/painel/clientes/${l.client_id}`} className="inline-flex min-h-9 items-center border border-line px-3 text-sm font-semibold hover:border-ink">
                      Ver cliente
                    </Link>
                  ) : (
                    <form action={converterLead}>
                      <input type="hidden" name="id" value={l.id} />
                      <QuickAction label="Virou cliente" />
                    </form>
                  )}
                  <form action={excluirLead}>
                    <input type="hidden" name="id" value={l.id} />
                    <QuickAction label="Excluir" tone="danger" confirmar={`Excluir o pedido de ${l.nome}?`} />
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
