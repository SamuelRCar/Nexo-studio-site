import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Drawer, SectionTitle, Empty, Tag, zapLink } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { ClienteFields, ProjetoFields } from "@/components/painel/forms";
import { salvarCliente, salvarProjeto, excluirCliente, lancarMensalidades } from "../../actions";
import { brl, dataBR, hojeISO, proximaMensalidade } from "@/lib/financeiro";
import { TIPOS, STATUS_PROJETO, SITUACAO_CLIENTE } from "@/lib/painel/schemas";

export const metadata = { title: "Cliente" };

export default async function Cliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await requireMembro();
  const { data: c } = await db
    .from("clients")
    .select("*, projects(id, titulo, tipo, status, valor, data_fechamento, data_entrega, link_site)")
    .eq("id", id)
    .maybeSingle();
  if (!c) notFound();

  const projetos = (c.projects ?? []) as {
    id: string; titulo: string; tipo: keyof typeof TIPOS; status: keyof typeof STATUS_PROJETO; valor: string | null;
    data_fechamento: string | null; data_entrega: string | null; link_site: string | null;
  }[];
  const zap = zapLink(c.whatsapp);
  const hoje = hojeISO();
  const { data: jaLancada } = await db.from("charges").select("id").eq("client_id", id).eq("mensalidade_ref", hoje.slice(0, 7)).maybeSingle();
  const mensal = c.mensalidade_ativa && c.mensalidade_dia ? { valor: c.mensalidade_valor, dia: c.mensalidade_dia as number, proxima: proximaMensalidade(c.mensalidade_dia as number, hoje) } : null;

  return (
    <div className="space-y-8">
      <p className="font-mono text-sm">
        <Link href="/painel/clientes" className="text-graphite hover:underline">Clientes</Link>
        <span className="text-stone"> / </span>
        {c.empresa}
      </p>
      <PageHeader title={c.empresa} sub={[c.contato_nome, c.cidade].filter(Boolean).join(" · ") || undefined}>
        {c.link_site && (
          <a href={c.link_site} target="_blank" rel="noopener" className="btn btn-ghost min-h-11 px-5 text-[15px]">Abrir site</a>
        )}
        {c.link_crm && (
          <a href={c.link_crm} target="_blank" rel="noopener" className="btn btn-ghost min-h-11 px-5 text-[15px]">Abrir CRM</a>
        )}
        {zap && (
          <a href={zap} target="_blank" rel="noopener" className="btn btn-primary min-h-11 px-5 text-[15px]">
            Chamar no WhatsApp
          </a>
        )}
      </PageHeader>

      <dl className="grid gap-x-8 gap-y-3 text-[15px] sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Situação", SITUACAO_CLIENTE[c.situacao as keyof typeof SITUACAO_CLIENTE]],
          ["CPF / CNPJ", c.cpf_cnpj],
          ["WhatsApp", c.whatsapp],
          ["E-mail", c.email],
          ["Instagram", c.instagram],
          ["Site", c.link_site],
          ["CRM", c.link_crm],
          ["Cliente desde", dataBR(c.created_at)],
        ].map(([k, v]) => (
          <div key={k} className="border-b border-line pb-2">
            <dt className="font-mono text-xs text-stone">{k}</dt>
            <dd className="mt-0.5 break-words">{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <section className="border border-line bg-white p-4 md:p-5">
        <p className="label">Mensalidade</p>
        {mensal ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-lg">
              <strong className="font-mono font-medium">{brl(mensal.valor)}</strong> todo dia {mensal.dia}
              <span className="text-graphite"> · próxima cobrança em {dataBR(mensal.proxima)}</span>
            </p>
            {jaLancada ? (
              <Tag tone="green">Mensalidade de {hoje.slice(5, 7)}/{hoje.slice(0, 4)} já lançada</Tag>
            ) : (
              <form action={lancarMensalidades}>
                <input type="hidden" name="client_id" value={c.id} />
                <QuickAction label="Lançar mensalidade do mês" tone="primary" />
              </form>
            )}
          </div>
        ) : (
          <p className="mt-2 text-graphite">Sem mensalidade. Ative em &ldquo;Editar dados&rdquo; informando valor e dia da cobrança.</p>
        )}
      </section>
      {c.notas && <p className="max-w-[720px] whitespace-pre-line text-graphite">{c.notas}</p>}

      <section>
        <SectionTitle>Projetos</SectionTitle>
        {projetos.length === 0 ? (
          <Empty title="Nenhum projeto para este cliente">Cadastre o serviço prestado logo abaixo.</Empty>
        ) : (
          <ul>
            {projetos.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/painel/projetos/${p.id}`} className="font-semibold hover:underline">{p.titulo}</Link>
                  <p className="text-sm text-graphite">
                    {TIPOS[p.tipo]} · fechado em {dataBR(p.data_fechamento)} · entrega {dataBR(p.data_entrega)}
                  </p>
                </div>
                {p.link_site && (
                  <a href={p.link_site} target="_blank" rel="noopener" className="font-mono text-xs text-cobalt hover:underline">
                    Ver site
                  </a>
                )}
                <Tag tone={p.status === "entregue" ? "green" : p.status === "cancelado" ? "muted" : "neutral"}>{STATUS_PROJETO[p.status]}</Tag>
                <span className="w-28 text-right font-mono tabular-nums">{brl(p.valor)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <Drawer label="Novo projeto para este cliente">
            <ActionForm action={salvarProjeto} submit="Criar projeto">
              <input type="hidden" name="client_id" value={c.id} />
              <ProjetoFields completo={false} />
            </ActionForm>
          </Drawer>
        </div>
      </section>

      <section>
        <SectionTitle>Dados do cliente</SectionTitle>
        <Drawer label="Editar dados">
          <ActionForm action={salvarCliente} submit="Salvar alterações" resetOnSuccess={false}>
            <input type="hidden" name="id" value={c.id} />
            <ClienteFields c={c} />
          </ActionForm>
        </Drawer>
        <form action={excluirCliente} className="mt-6">
          <input type="hidden" name="id" value={c.id} />
          <QuickAction
            label="Excluir cliente"
            tone="danger"
            confirmar={`Excluir ${c.empresa}? Os projetos e cobranças dele também serão apagados. Não dá para desfazer.`}
          />
        </form>
      </section>
    </div>
  );
}
