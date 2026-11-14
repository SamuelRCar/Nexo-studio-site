import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Drawer, SectionTitle, Empty, Field, Select, Tag } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { ProjetoFields } from "@/components/painel/forms";
import { CobrancaRow, type CobrancaLinha } from "@/components/painel/CobrancaRow";
import { Checklist } from "@/components/painel/Checklist";
import { salvarProjeto, excluirProjeto, criarCobranca, gerarParcelas } from "../../actions";
import { brl, dataBR, hojeISO } from "@/lib/financeiro";
import { FORMAS, TIPOS, STATUS_PROJETO } from "@/lib/painel/schemas";

export const metadata = { title: "Projeto" };

export default async function Projeto({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await requireMembro();
  const { data: p } = await db.from("projects").select("*, clients(id, empresa, link_site, link_crm)").eq("id", id).maybeSingle();
  const { data: tarefas } = await db.from("project_tasks").select("id, titulo, feito").eq("project_id", id).order("ordem").order("created_at");
  if (!p) notFound();
  const { data: cobs } = await db
    .from("charges")
    .select("id, descricao, vencimento, valor, status, forma, pago_em")
    .eq("project_id", id)
    .order("vencimento")
    .returns<CobrancaLinha[]>();

  const hoje = hojeISO();
  const lista = cobs ?? [];
  const recebido = lista.filter((c) => c.status === "pago").reduce((s, c) => s + Number(c.valor), 0);
  const emAberto = lista.filter((c) => c.status === "pendente").reduce((s, c) => s + Number(c.valor), 0);
  const cli = p.clients as { id: string; empresa: string; link_site: string | null; link_crm: string | null };
  const semCobranca = Number(p.valor || 0) - recebido - emAberto;

  return (
    <div className="space-y-8">
      <p className="font-mono text-sm">
        <Link href="/painel/clientes" className="text-graphite hover:underline">Clientes</Link>
        <span className="text-stone"> / </span>
        <Link href={`/painel/clientes/${cli.id}`} className="text-graphite hover:underline">{cli.empresa}</Link>
        <span className="text-stone"> / </span>
        {p.titulo}
      </p>
      <PageHeader title={p.titulo} sub={`${TIPOS[p.tipo as keyof typeof TIPOS]} para ${cli.empresa}`}>
        <Tag tone={p.status === "entregue" ? "green" : "neutral"}>{STATUS_PROJETO[p.status as keyof typeof STATUS_PROJETO]}</Tag>
        {(p.link_site || cli.link_site) && (
          <a href={(p.link_site || cli.link_site)!} target="_blank" rel="noopener" className="btn btn-ghost min-h-11 px-5 text-[15px]">
            Abrir site entregue
          </a>
        )}
        {cli.link_crm && (
          <a href={cli.link_crm} target="_blank" rel="noopener" className="btn btn-ghost min-h-11 px-5 text-[15px]">
            Abrir CRM
          </a>
        )}
      </PageHeader>

      <dl className="grid gap-x-8 gap-y-3 text-[15px] sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Valor do contrato", brl(p.valor)],
          ["Fechamento", dataBR(p.data_fechamento)],
          ["Entrega", dataBR(p.data_entrega)],
          ["Pagamento", p.forma_pagamento ? `${FORMAS[p.forma_pagamento as keyof typeof FORMAS]}${p.parcelas ? ` em ${p.parcelas}x` : ""}` : "—"],
        ].map(([k, v]) => (
          <div key={k} className="border-b border-line pb-2">
            <dt className="font-mono text-xs text-stone">{k}</dt>
            <dd className="mt-0.5">{v}</dd>
          </div>
        ))}
      </dl>

      <section>
        <SectionTitle>Checklist de entrega</SectionTitle>
        <Checklist projectId={p.id} tarefas={tarefas ?? []} />
      </section>

      <section>
        <SectionTitle>Cobranças</SectionTitle>
        <p className="mb-4 text-graphite">
          Recebido <strong className="font-mono font-medium text-ok">{brl(recebido)}</strong> · em aberto{" "}
          <strong className="font-mono font-medium">{brl(emAberto)}</strong>
          {semCobranca > 0.009 && (
            <>
              {" "}· <span className="text-cobalt">{brl(semCobranca)} do contrato ainda sem cobrança lançada</span>
            </>
          )}
        </p>
        {Number(p.valor) > 0 && (
          <div className="mb-4 h-2 bg-line" role="progressbar" aria-label="Quanto do contrato já foi recebido" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((recebido / Number(p.valor)) * 100))}>
            <div className="h-full bg-ok" style={{ width: `${Math.min(100, (recebido / Number(p.valor)) * 100)}%` }} />
          </div>
        )}
        {lista.length === 0 ? (
          <Empty title="Nenhuma cobrança lançada">Gere as parcelas do contrato de uma vez ou lance uma cobrança avulsa.</Empty>
        ) : (
          <ul>{lista.map((c) => <CobrancaRow key={c.id} c={c} hoje={hoje} />)}</ul>
        )}
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Drawer label="Gerar parcelas do contrato">
            <ActionForm action={gerarParcelas} submit="Gerar parcelas">
              <input type="hidden" name="project_id" value={p.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Valor total (R$)" name="total" required inputMode="decimal" defaultValue={p.valor ? String(p.valor).replace(".", ",") : ""} />
                <Field label="Parcelas" name="parcelas" type="number" required defaultValue={p.parcelas ?? 1} />
                <Field label="Primeiro vencimento" name="primeiro" type="date" required defaultValue={hoje} />
                <Select label="Forma" name="forma" options={FORMAS} defaultValue={p.forma_pagamento} />
              </div>
            </ActionForm>
          </Drawer>
          <Drawer label="Lançar cobrança avulsa">
            <ActionForm action={criarCobranca} submit="Lançar cobrança">
              <input type="hidden" name="project_id" value={p.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Descrição" name="descricao" placeholder="Entrada, manutenção…" className="sm:col-span-2" />
                <Field label="Valor (R$)" name="valor" required inputMode="decimal" />
                <Field label="Vencimento" name="vencimento" type="date" required />
                <Select label="Forma" name="forma" options={FORMAS} defaultValue={p.forma_pagamento} />
              </div>
            </ActionForm>
          </Drawer>
        </div>
      </section>

      <section>
        <SectionTitle>Dados do projeto</SectionTitle>
        <Drawer label="Editar projeto e vitrine do site">
          <ActionForm action={salvarProjeto} submit="Salvar alterações" resetOnSuccess={false}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="client_id" value={cli.id} />
            <ProjetoFields p={p} />
          </ActionForm>
        </Drawer>
        {p.notas && <p className="mt-4 max-w-[720px] whitespace-pre-line text-graphite">{p.notas}</p>}
        <form action={excluirProjeto} className="mt-6">
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="client_id" value={cli.id} />
          <QuickAction label="Excluir projeto" tone="danger" confirmar={`Excluir ${p.titulo} e todas as cobranças dele? Não dá para desfazer.`} />
        </form>
      </section>
    </div>
  );
}
