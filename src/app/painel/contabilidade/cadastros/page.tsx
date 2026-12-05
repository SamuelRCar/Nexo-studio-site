import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, Drawer, Field, Select, Tag } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { ContabAbas, Painel } from "@/components/painel/contab";
import { salvarConta, excluirConta, salvarCentro, excluirCentro, salvarConfig } from "../../actions";
import { carregarConfig } from "@/lib/painel/contabil-dados";
import { brl } from "@/lib/financeiro";
import { DRE_LINHAS } from "@/lib/painel/schemas";

export const metadata = { title: "Cadastros da contabilidade" };

type Conta = { id: string; codigo: string; nome: string; grupo: string; natureza: string; dre_linha: string | null; obs: string | null };
type Centro = { id: string; codigo: string; nome: string; responsavel: string | null; orcamento_mensal: string | number; obs: string | null };

const NATUREZAS = { Devedora: "Devedora", Credora: "Credora" };

function CamposConta({ c }: { c?: Conta }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Field label="Código" name="codigo" required defaultValue={c?.codigo} placeholder="6.1.09" />
      <Field label="Nome da conta" name="nome" required defaultValue={c?.nome} className="md:col-span-2" />
      <Field label="Grupo" name="grupo" required defaultValue={c?.grupo} placeholder="Despesas Operacionais" />
      <Select label="Natureza" name="natureza" required options={NATUREZAS} defaultValue={c?.natureza ?? "Devedora"} />
      <Select label="Aparece no DRE como" name="dre_linha" options={DRE_LINHAS} defaultValue={c?.dre_linha} empty="Não aparece (conta de balanço)" />
      <Field label="Observação" name="obs" defaultValue={c?.obs} className="md:col-span-3" />
    </div>
  );
}

function CamposCentro({ c }: { c?: Centro }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Field label="Código" name="codigo" required defaultValue={c?.codigo} placeholder="CC06" />
      <Field label="Nome" name="nome" required defaultValue={c?.nome} className="md:col-span-2" />
      <Field label="Responsável" name="responsavel" defaultValue={c?.responsavel} />
      <Field label="Orçamento mensal (R$)" name="orcamento_mensal" inputMode="decimal" defaultValue={c ? String(c.orcamento_mensal).replace(".", ",") : ""} placeholder="0,00" />
      <Field label="Observação" name="obs" defaultValue={c?.obs} />
    </div>
  );
}

export default async function Cadastros() {
  const { db, membro } = await requireMembro();
  const [config, { data: contas }, { data: centros }] = await Promise.all([
    carregarConfig(db),
    db.from("accounts").select("id, codigo, nome, grupo, natureza, dre_linha, obs").order("ordem").returns<Conta[]>(),
    db.from("cost_centers").select("id, codigo, nome, responsavel, orcamento_mensal, obs").order("codigo").returns<Centro[]>(),
  ]);
  const admin = membro.papel === "admin";
  const grupos = new Map<string, Conta[]>();
  (contas ?? []).forEach((c) => grupos.set(c.grupo, [...(grupos.get(c.grupo) ?? []), c]));
  const dec = (v: number) => (v ? String(v).replace(".", ",") : "");

  return (
    <div className="space-y-6">
      <PageHeader title="Cadastros" sub="Dados da empresa, plano de contas e centros de custo. Revise o plano de contas com o seu contador." />
      <ContabAbas ativa="cadastros" />

      <Painel titulo="Dados da empresa" sub="Usados nos indicadores: saldo inicial do caixa, meta de receita recorrente e reserva.">
        {!admin && <p className="mb-3 text-sm text-graphite">Só administradores alteram estes dados.</p>}
        <ActionForm action={salvarConfig} submit="Salvar dados" resetOnSuccess={false}>
          <fieldset disabled={!admin} className="grid gap-4 md:grid-cols-3">
            <Field label="Nome fantasia" name="nome_fantasia" defaultValue={config.nome_fantasia} />
            <Field label="Razão social" name="razao_social" defaultValue={config.razao_social} placeholder="Preencher após a abertura" />
            <Field label="CNPJ" name="cnpj" inputMode="numeric" defaultValue={config.cnpj} placeholder="Preencher após a abertura" />
            <Field label="Natureza jurídica" name="natureza_juridica" defaultValue={config.natureza_juridica} placeholder="Confirmar com o contador" />
            <Field label="Regime tributário" name="regime" defaultValue={config.regime} placeholder="A definir após a abertura" />
            <Field label="Exercício (ano)" name="exercicio" type="number" inputMode="numeric" defaultValue={config.exercicio} />
            <Field label="Saldo inicial do caixa (R$)" name="saldo_inicial" inputMode="decimal" defaultValue={dec(config.saldo_inicial)} hint="Dinheiro da empresa no começo do controle." />
            <Field label="Meta de receita recorrente (R$/mês)" name="meta_mrr" inputMode="decimal" defaultValue={dec(config.meta_mrr)} />
            <Field label="Reserva de caixa (meses de despesa)" name="reserva_meses" type="number" inputMode="numeric" defaultValue={config.reserva_meses} />
          </fieldset>
        </ActionForm>
      </Painel>

      <Painel titulo="Plano de contas" sub="Como as receitas e despesas são classificadas. Receitas vêm das cobranças; despesas, das contas a pagar.">
        <div className="mb-4">
          <Drawer label="Nova conta">
            <ActionForm action={salvarConta} submit="Salvar conta">
              <CamposConta />
            </ActionForm>
          </Drawer>
        </div>
        {grupos.size === 0 ? (
          <Empty title="Plano de contas vazio" />
        ) : (
          <div className="space-y-6">
            {[...grupos.entries()].map(([g, itens]) => (
              <div key={g}>
                <h3 className="border-b border-ink pb-1.5 text-sm font-bold">{g}</h3>
                <ul>
                  {itens.map((c) => (
                    <li key={c.id} className="border-b border-line py-2.5">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <span className="w-16 font-mono text-sm text-stone">{c.codigo}</span>
                        <p className="min-w-0 flex-1 font-semibold">{c.nome}</p>
                        {c.dre_linha ? <Tag tone="blue">{DRE_LINHAS[c.dre_linha as keyof typeof DRE_LINHAS]}</Tag> : <Tag tone="muted">Balanço</Tag>}
                        <span className="w-16 font-mono text-xs text-stone">{c.natureza}</span>
                        <form action={excluirConta}>
                          <input type="hidden" name="id" value={c.id} />
                          <QuickAction label="Excluir" tone="danger" confirmar={`Excluir a conta ${c.codigo} ${c.nome}? Contas já usadas em contas a pagar não podem ser excluídas.`} />
                        </form>
                      </div>
                      <div className="mt-2">
                        <Drawer label="Editar">
                          <ActionForm action={salvarConta} submit="Salvar alterações" resetOnSuccess={false}>
                            <input type="hidden" name="id" value={c.id} />
                            <CamposConta c={c} />
                          </ActionForm>
                        </Drawer>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Painel>

      <Painel titulo="Centros de custo" sub="Mostram onde o dinheiro é gasto. O orçamento mensal de cada um aparece em Orçamento.">
        <div className="mb-4">
          <Drawer label="Novo centro de custo">
            <ActionForm action={salvarCentro} submit="Salvar centro">
              <CamposCentro />
            </ActionForm>
          </Drawer>
        </div>
        {(centros ?? []).length === 0 ? (
          <Empty title="Nenhum centro de custo" />
        ) : (
          <ul>
            {(centros ?? []).map((c) => (
              <li key={c.id} className="border-b border-line py-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <span className="w-12 font-mono text-sm text-stone">{c.codigo}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.nome}</p>
                    <p className="text-sm text-graphite">{[c.responsavel, c.obs].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className="font-mono text-sm tabular-nums">{Number(c.orcamento_mensal) > 0 ? `${brl(c.orcamento_mensal)}/mês` : "sem orçamento"}</span>
                  <form action={excluirCentro}>
                    <input type="hidden" name="id" value={c.id} />
                    <QuickAction label="Excluir" tone="danger" confirmar={`Excluir o centro ${c.nome}? As contas a pagar dele ficam sem centro.`} />
                  </form>
                </div>
                <div className="mt-2">
                  <Drawer label="Editar">
                    <ActionForm action={salvarCentro} submit="Salvar alterações" resetOnSuccess={false}>
                      <input type="hidden" name="id" value={c.id} />
                      <CamposCentro c={c} />
                    </ActionForm>
                  </Drawer>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Painel>
    </div>
  );
}
