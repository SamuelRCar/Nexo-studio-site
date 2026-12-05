import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Empty, Drawer, Field } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { ContabAbas, MesNav, Kpi, Barra, Painel, mesValido, pct } from "@/components/painel/contab";
import { SelectConta, SelectCentro } from "@/components/painel/contab-forms";
import { salvarOrcamento, excluirOrcamento } from "../../actions";
import { carregarContabilidade } from "@/lib/painel/contabil-dados";
import { realizadoConta, situacaoOrcamento } from "@/lib/contabil";
import { brl, hojeISO } from "@/lib/financeiro";

export const metadata = { title: "Orçamento" };

type Meta = {
  id: string; orcado: string | number; account_id: string; cost_center_id: string | null;
  accounts: { codigo: string; nome: string; dre_linha: string | null } | null;
  cost_centers: { nome: string } | null;
};

const TOM_BARRA = {
  ok: "ok", atencao: "atencao", estourou: "alerta", baixo: "cobalto",
} as const;

export default async function Orcamento({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { db } = await requireMembro();
  const hoje = hojeISO();
  const ym = mesValido((await searchParams).mes, hoje);
  const [{ cobr, pag, pagLinhas, movs }, { data: metas }, { data: contas }, { data: centros }] = await Promise.all([
    carregarContabilidade(db),
    db
      .from("budgets")
      .select("id, orcado, account_id, cost_center_id, accounts(codigo, nome, dre_linha), cost_centers(nome)")
      .eq("mes", `${ym}-01`)
      .returns<Meta[]>(),
    db.from("accounts").select("id, codigo, nome, grupo, dre_linha").not("dre_linha", "is", null).order("ordem"),
    db.from("cost_centers").select("id, codigo, nome, orcamento_mensal").order("codigo"),
  ]);

  const linhas = (metas ?? [])
    .map((m) => {
      const conta = { id: m.account_id, codigo: m.accounts?.codigo ?? "", dre_linha: m.accounts?.dre_linha ?? null };
      const orcado = Number(m.orcado) || 0;
      const realizado = realizadoConta(ym, conta, m.cost_center_id, cobr, pag, movs);
      const receita = conta.dre_linha === "receita";
      return { m, receita, orcado, realizado, desvio: realizado - orcado, sit: situacaoOrcamento(orcado, realizado, receita) };
    })
    .sort((a, b) => (a.m.accounts?.codigo ?? "").localeCompare(b.m.accounts?.codigo ?? ""));

  const receitas = linhas.filter((l) => l.receita);
  const despesas = linhas.filter((l) => !l.receita);
  const tot = (xs: typeof linhas, k: "orcado" | "realizado") => xs.reduce((s, l) => s + l[k], 0);

  // gasto do mês por centro de custo x teto cadastrado no centro
  const doMes = pagLinhas.filter((p) => p.status !== "cancelado" && p.competencia.startsWith(ym) && p.accounts?.dre_linha);
  const centrosTeto = (centros ?? [])
    .filter((c) => Number(c.orcamento_mensal) > 0)
    .map((c) => ({ nome: c.nome as string, teto: Number(c.orcamento_mensal), gasto: doMes.filter((p) => p.cost_center_id === c.id).reduce((s, p) => s + Number(p.valor), 0) }));

  const Tabela = ({ itens, titulo }: { itens: typeof linhas; titulo: string }) => (
    <Painel titulo={titulo}>
      {itens.length === 0 ? (
        <p className="text-graphite">Nenhuma meta definida neste mês.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-ink font-mono text-xs text-stone">
              <tr>
                <th className="py-2 pr-3 font-normal">Conta</th>
                <th className="py-2 pr-3 text-right font-normal">Orçado</th>
                <th className="py-2 pr-3 text-right font-normal">Realizado</th>
                <th className="py-2 pr-3 text-right font-normal">Desvio</th>
                <th className="w-44 py-2 pr-3 font-normal">Execução</th>
                <th className="py-2 font-normal"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {itens.map((l) => (
                <tr key={l.m.id} className="border-b border-line align-middle">
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{l.m.accounts?.nome}</p>
                    <p className="font-mono text-xs text-stone">{l.m.accounts?.codigo}{l.m.cost_centers ? ` · ${l.m.cost_centers.nome}` : ""}</p>
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{brl(l.orcado)}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{brl(l.realizado)}</td>
                  <td className={`py-3 pr-3 text-right font-mono tabular-nums ${l.sit.tom === "estourou" ? "text-alert" : ""}`}>
                    {l.desvio > 0 ? "+" : l.desvio < 0 ? "−" : ""}{brl(Math.abs(l.desvio))}
                  </td>
                  <td className="py-3 pr-3">
                    <Barra pct={Number.isFinite(l.sit.pct) ? l.sit.pct : 1} tom={TOM_BARRA[l.sit.tom]} rotulo={`Execução de ${l.m.accounts?.nome}`} />
                    <p className="mt-1 font-mono text-xs text-stone">{Number.isFinite(l.sit.pct) ? pct(l.sit.pct) : "sem meta"}</p>
                  </td>
                  <td className="py-3 text-right">
                    <form action={excluirOrcamento}>
                      <input type="hidden" name="id" value={l.m.id} />
                      <QuickAction label="Remover" tone="danger" confirmar="Remover esta meta?" />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Painel>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Orçamento" sub="Defina quanto quer ganhar e gastar por conta. O realizado é calculado sozinho a partir das cobranças e contas a pagar." />
      <ContabAbas ativa="orcamento" />
      <MesNav base="/painel/contabilidade/orcamento" mes={ym} hoje={hoje} />

      <Drawer label="Definir meta do mês">
        <ActionForm action={salvarOrcamento} submit="Salvar meta">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Mês" name="mes" type="month" required defaultValue={ym} />
            <SelectConta contas={contas ?? []} className="md:col-span-2" />
            <SelectCentro centros={centros ?? []} />
            <Field label="Valor orçado (R$)" name="orcado" required inputMode="decimal" placeholder="1.500,00" />
            <Field label="Repetir por quantos meses" name="repetir" type="number" inputMode="numeric" placeholder="1" hint="Aplica a mesma meta nos meses seguintes (até 12). Substitui a meta que já existir." />
          </div>
        </ActionForm>
      </Drawer>

      {linhas.length === 0 ? (
        <Empty title="Nenhuma meta neste mês">Defina a primeira acima, por exemplo &ldquo;Hospedagem/servidores: R$ 300&rdquo; ou &ldquo;Receita de sites: R$ 4.000&rdquo;.</Empty>
      ) : (
        <>
          <section aria-label="Totais" className="grid gap-3 sm:grid-cols-3 lg:gap-4">
            <Kpi rotulo="Receita: realizado x meta" valor={brl(tot(receitas, "realizado"))} sub={`meta ${brl(tot(receitas, "orcado"))}`} tom="cobalto" />
            <Kpi rotulo="Despesas: realizado x teto" valor={brl(tot(despesas, "realizado"))} sub={`teto ${brl(tot(despesas, "orcado"))}`} tom={tot(despesas, "realizado") > tot(despesas, "orcado") && tot(despesas, "orcado") > 0 ? "alerta" : "neutro"} />
            <Kpi rotulo="Resultado previsto na meta" valor={brl(tot(receitas, "orcado") - tot(despesas, "orcado"))} sub="receita orçada − despesa orçada" />
          </section>
          <Tabela itens={receitas} titulo="Receitas" />
          <Tabela itens={despesas} titulo="Despesas e custos" />
        </>
      )}

      {centrosTeto.length > 0 && (
        <Painel titulo="Centros de custo" sub="Gasto do mês contra o orçamento mensal de cada centro (definido em Cadastros).">
          <ul className="space-y-4">
            {centrosTeto.map((c) => {
              const s = situacaoOrcamento(c.teto, c.gasto, false);
              return (
                <li key={c.nome}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold">{c.nome}</span>
                    <span className="font-mono tabular-nums">{brl(c.gasto)} <span className="text-stone">de {brl(c.teto)} · {pct(s.pct)}</span></span>
                  </div>
                  <div className="mt-1"><Barra pct={s.pct} tom={TOM_BARRA[s.tom]} rotulo={`Gasto de ${c.nome}`} /></div>
                </li>
              );
            })}
          </ul>
        </Painel>
      )}
    </div>
  );
}
