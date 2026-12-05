import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, SectionTitle, Empty, Drawer, Field, Select, SituacaoBadge } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { ContabAbas, Kpi } from "@/components/painel/contab";
import { SelectConta, SelectCentro } from "@/components/painel/contab-forms";
import { marcarPagar, excluirPagar, salvarPagar } from "../../actions";
import { carregarContabilidade, type PagarLinha } from "@/lib/painel/contabil-dados";
import { brl, dataBR, hojeISO, situacaoCobranca } from "@/lib/financeiro";
import { FORMAS } from "@/lib/painel/schemas";

export const metadata = { title: "Contas a pagar" };

function Acao({ id, acao, label, tone, confirmar }: { id: string; acao: string; label: string; tone?: "primary" | "danger" | "neutral"; confirmar?: string }) {
  return (
    <form action={marcarPagar}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="acao" value={acao} />
      <QuickAction label={label} tone={tone} confirmar={confirmar} />
    </form>
  );
}

function Linha({ p, hoje }: { p: PagarLinha; hoje: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{p.fornecedor}</p>
        <p className="truncate text-sm text-graphite">
          {p.accounts?.nome}
          {p.cost_centers ? ` · ${p.cost_centers.nome}` : ""}
          {p.descricao ? ` · ${p.descricao}` : ""}
        </p>
        <p className="font-mono text-xs text-stone">
          vence {dataBR(p.vencimento)}
          {p.forma ? ` · ${FORMAS[p.forma as keyof typeof FORMAS]}` : ""}
          {p.pago_em ? ` · paga em ${dataBR(p.pago_em)}` : ""}
        </p>
      </div>
      <span className="w-28 text-right font-mono tabular-nums">{brl(p.valor)}</span>
      <SituacaoBadge s={situacaoCobranca(p, hoje)} />
      <div className="flex flex-wrap gap-2">
        {p.status === "pendente" ? <Acao id={p.id} acao="pagar" label="Paguei" tone="primary" /> : <Acao id={p.id} acao="reabrir" label="Reabrir" />}
        {p.status === "pendente" && <Acao id={p.id} acao="cancelar" label="Cancelar" confirmar="Cancelar esta conta?" />}
        <form action={excluirPagar}>
          <input type="hidden" name="id" value={p.id} />
          <QuickAction label="Excluir" tone="danger" confirmar="Excluir esta conta a pagar? Não dá para desfazer." />
        </form>
      </div>
    </li>
  );
}

export default async function Pagar() {
  const { db } = await requireMembro();
  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);
  const [{ pagLinhas }, { data: contas }, { data: centros }] = await Promise.all([
    carregarContabilidade(db),
    db.from("accounts").select("id, codigo, nome, grupo, dre_linha").order("ordem"),
    db.from("cost_centers").select("id, codigo, nome").order("codigo"),
  ]);
  // contas de receita não se "pagam"
  const contasPagar = (contas ?? []).filter((c) => c.dre_linha !== "receita" && c.dre_linha !== "fin_receita");
  const fornecedores = [...new Set(pagLinhas.map((p) => p.fornecedor))].sort();

  const pend = pagLinhas.filter((p) => p.status === "pendente");
  const atrasadas = pend.filter((p) => p.vencimento < hoje);
  const doMes = pend.filter((p) => p.vencimento >= hoje && p.vencimento.startsWith(mes));
  const proximas = pend.filter((p) => p.vencimento.slice(0, 7) > mes);
  const pagas = pagLinhas.filter((p) => p.status === "pago" && p.pago_em?.startsWith(mes)).sort((a, b) => (b.pago_em ?? "").localeCompare(a.pago_em ?? ""));
  const soma = (xs: PagarLinha[]) => xs.reduce((s, x) => s + Number(x.valor), 0);

  const grupos = [
    { t: "Atrasadas", itens: atrasadas, vazio: "Nenhuma conta atrasada." },
    { t: "Vencem neste mês", itens: doMes, vazio: "Nada mais vence neste mês." },
    { t: "Próximos meses", itens: proximas, vazio: "Nenhuma conta lançada para os próximos meses." },
    { t: "Pagas neste mês", itens: pagas, vazio: "Nenhum pagamento registrado neste mês ainda." },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Contas a pagar" sub="Fornecedores, assinaturas, impostos e outras despesas. Marque “Paguei” quando sair do caixa." />
      <ContabAbas ativa="pagar" />

      <section aria-label="Totais" className="grid gap-3 sm:grid-cols-3 lg:gap-4">
        <Kpi rotulo="Atrasado" valor={brl(soma(atrasadas))} tom={atrasadas.length ? "alerta" : "neutro"} sub={`${atrasadas.length} ${atrasadas.length === 1 ? "conta" : "contas"}`} />
        <Kpi rotulo="A pagar neste mês" valor={brl(soma(doMes))} sub={`${doMes.length} ${doMes.length === 1 ? "conta" : "contas"}`} />
        <Kpi rotulo="Pago neste mês" valor={brl(soma(pagas))} tom="ok" sub={`${pagas.length} ${pagas.length === 1 ? "pagamento" : "pagamentos"}`} />
      </section>

      <Drawer label="Lançar conta a pagar">
        <ActionForm action={salvarPagar} submit="Salvar conta">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label htmlFor="f-fornecedor" className="text-sm font-semibold">Fornecedor</label>
              <input id="f-fornecedor" name="fornecedor" required list="fornecedores" autoComplete="off" className="mt-1.5 block min-h-11 w-full border border-line bg-white px-3 text-[15px] text-ink outline-none transition-colors focus:border-cobalt" placeholder="Ex.: Hospedagem, Contador, Google" />
              <datalist id="fornecedores">{fornecedores.map((f) => <option key={f} value={f} />)}</datalist>
            </div>
            <Field label="Valor (R$)" name="valor" required inputMode="decimal" placeholder="89,90" />
            <SelectConta contas={contasPagar} className="md:col-span-2" />
            <SelectCentro centros={centros ?? []} />
            <Field label="Vencimento" name="vencimento" type="date" required defaultValue={hoje} />
            <Field label="Mês de competência" name="competencia" type="month" hint="Em branco: o mês do vencimento." />
            <Select label="Forma de pagamento" name="forma" options={FORMAS} />
            <Field label="Descrição" name="descricao" className="md:col-span-2" placeholder="Ex.: Plano anual do domínio" />
            <Field label="Repetir por quantos meses" name="repetir" type="number" inputMode="numeric" placeholder="1" hint="Para despesa fixa: cria uma conta por mês, de 1 a 36." />
          </div>
        </ActionForm>
      </Drawer>

      {grupos.map((g) => (
        <section key={g.t}>
          <SectionTitle>
            {g.t} <span className="font-mono text-sm font-normal text-stone">· {g.itens.length}</span>
          </SectionTitle>
          {g.itens.length === 0 ? <Empty title={g.vazio} /> : <ul>{g.itens.map((p) => <Linha key={p.id} p={p} hoje={hoje} />)}</ul>}
        </section>
      ))}
    </div>
  );
}
