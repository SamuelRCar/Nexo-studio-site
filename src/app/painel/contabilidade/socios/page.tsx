import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, Drawer, Field, Select, Tag } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { ContabAbas, Kpi, Painel } from "@/components/painel/contab";
import { salvarSocio, excluirSocio, salvarMovimento, excluirMovimento } from "../../actions";
import { sinalSocio } from "@/lib/contabil";
import { brl, dataBR, hojeISO } from "@/lib/financeiro";
import { TIPOS_MOV_SOCIO } from "@/lib/painel/schemas";

export const metadata = { title: "Sócios" };

type Mov = {
  id: string; data: string; tipo: keyof typeof TIPOS_MOV_SOCIO; descricao: string | null; valor: string | number;
  documento: string | null; aprovado_por: string | null; partners: { nome: string } | null;
};

export default async function Socios() {
  const { db, membro } = await requireMembro();
  const hoje = hojeISO();
  const ano = hoje.slice(0, 4);
  const [{ data: socios }, { data: movs }] = await Promise.all([
    db.from("partners").select("id, nome, participacao").order("nome"),
    db.from("partner_moves").select("id, data, tipo, descricao, valor, documento, aprovado_por, partners(nome)").order("data", { ascending: false }).limit(300).returns<Mov[]>(),
  ]);
  const lista = movs ?? [];
  const soma = (f: (m: Mov) => boolean) => lista.filter(f).reduce((s, m) => s + Number(m.valor), 0);
  const aportes = soma((m) => m.tipo === "aporte");
  const emprestimoAberto = soma((m) => m.tipo === "emprestimo") - soma((m) => m.tipo === "devolucao");
  const prolaboreAno = soma((m) => m.tipo === "prolabore" && m.data.startsWith(ano));
  const lucrosAno = soma((m) => m.tipo === "distribuicao" && m.data.startsWith(ano));
  const totalPart = (socios ?? []).reduce((s, x) => s + Number(x.participacao), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Sócios" sub="Aportes, empréstimos, pró-labore e distribuição de lucros, separados do dinheiro pessoal. Tudo aqui entra no caixa, e o pró-labore também entra como despesa no DRE." />
      <ContabAbas ativa="socios" />

      <section aria-label="Totais" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi rotulo="Aportes de capital" valor={brl(aportes)} />
        <Kpi rotulo="Empréstimos em aberto" valor={brl(emprestimoAberto)} sub="o que a empresa deve aos sócios" tom={emprestimoAberto > 0 ? "cobalto" : "neutro"} />
        <Kpi rotulo={`Pró-labore em ${ano}`} valor={brl(prolaboreAno)} />
        <Kpi rotulo={`Lucros distribuídos em ${ano}`} valor={brl(lucrosAno)} />
      </section>

      <Painel titulo="Quadro societário" sub="Quem são os sócios e o percentual de cada um.">
        {(socios ?? []).length === 0 ? (
          <Empty title="Nenhum sócio cadastrado">Cadastre os sócios para registrar aportes e retiradas.</Empty>
        ) : (
          <ul>
            {(socios ?? []).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 border-b border-line py-3">
                <p className="min-w-0 flex-1 font-semibold">{s.nome}</p>
                <span className="font-mono tabular-nums">{Number(s.participacao).toString().replace(".", ",")}%</span>
                <Drawer label="Editar">
                  <ActionForm action={salvarSocio} submit="Salvar alterações" resetOnSuccess={false}>
                    <input type="hidden" name="id" value={s.id} />
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="Nome" name="nome" required defaultValue={s.nome} />
                      <Field label="Participação (%)" name="participacao" inputMode="decimal" defaultValue={String(s.participacao).replace(".", ",")} />
                    </div>
                  </ActionForm>
                </Drawer>
                <form action={excluirSocio}>
                  <input type="hidden" name="id" value={s.id} />
                  <QuickAction label="Excluir" tone="danger" confirmar={`Excluir ${s.nome}? Sócios com movimentações não podem ser excluídos.`} />
                </form>
              </li>
            ))}
          </ul>
        )}
        {(socios ?? []).length > 0 && Math.abs(totalPart - 100) > 0.01 && (
          <p className="mt-3 text-sm text-alert" role="status">A soma das participações é {totalPart.toString().replace(".", ",")}%. Ela deveria fechar em 100%.</p>
        )}
        <div className="mt-4">
          <Drawer label="Cadastrar sócio">
            <ActionForm action={salvarSocio} submit="Salvar sócio">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Nome" name="nome" required />
                <Field label="Participação (%)" name="participacao" inputMode="decimal" placeholder="50" />
              </div>
            </ActionForm>
          </Drawer>
        </div>
      </Painel>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-2">
          <h2 className="text-lg font-bold tracking-[-0.01em]">Movimentações</h2>
        </div>
        {(socios ?? []).length > 0 && (
          <div className="mb-4">
            <Drawer label="Registrar movimentação">
              <ActionForm action={salvarMovimento} submit="Salvar movimentação">
                <div className="grid gap-4 md:grid-cols-3">
                  <Select label="Sócio" name="partner_id" required options={(socios ?? []).map((s) => [s.id, s.nome] as [string, string])} empty="Escolha" />
                  <Select label="Tipo" name="tipo" required options={TIPOS_MOV_SOCIO} empty="Escolha" />
                  <Field label="Data" name="data" type="date" required defaultValue={hoje} />
                  <Field label="Valor (R$)" name="valor" required inputMode="decimal" />
                  <Field label="Documento / referência" name="documento" placeholder="Recibo, comprovante…" />
                  <Field label="Aprovado por" name="aprovado_por" />
                  <Field label="Descrição" name="descricao" className="md:col-span-3" />
                </div>
              </ActionForm>
            </Drawer>
          </div>
        )}
        {lista.length === 0 ? (
          <Empty title="Nenhuma movimentação registrada" />
        ) : (
          <ul>
            {lista.map((m) => {
              const s = sinalSocio(m.tipo);
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{m.partners?.nome} <span className="font-normal text-graphite">· {TIPOS_MOV_SOCIO[m.tipo]}</span></p>
                    <p className="truncate text-sm text-graphite">
                      {[m.descricao, m.documento && `Doc: ${m.documento}`, m.aprovado_por && `Aprovado por ${m.aprovado_por}`].filter(Boolean).join(" · ")}
                    </p>
                    <p className="font-mono text-xs text-stone">{dataBR(m.data)}</p>
                  </div>
                  <Tag tone={s > 0 ? "green" : "muted"}>{s > 0 ? "Entra no caixa" : "Sai do caixa"}</Tag>
                  <span className={`w-28 text-right font-mono tabular-nums ${s > 0 ? "text-ok" : ""}`}>{s > 0 ? "+" : "−"}{brl(m.valor)}</span>
                  {membro.papel === "admin" && (
                    <form action={excluirMovimento}>
                      <input type="hidden" name="id" value={m.id} />
                      <QuickAction label="Excluir" tone="danger" confirmar="Excluir esta movimentação? Não dá para desfazer." />
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
