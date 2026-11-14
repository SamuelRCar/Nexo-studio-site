import Link from "next/link";
import { brl, dataBR, situacaoCobranca } from "@/lib/financeiro";
import { FORMAS } from "@/lib/painel/schemas";
import { SituacaoBadge } from "./ui";
import { QuickAction } from "./ActionForm";
import { marcarCobranca, excluirCobranca } from "@/app/painel/actions";

export type CobrancaLinha = {
  id: string; descricao: string | null; vencimento: string; valor: string | number; status: string;
  forma: string | null; pago_em: string | null;
  mensalidade_ref?: string | null;
  projects?: { id: string; titulo: string; tipo?: string; clients?: { id: string; empresa: string } | null } | null;
  clients?: { id: string; empresa: string; contato_nome?: string | null; whatsapp?: string | null; link_site?: string | null } | null;
};

function Acao({ id, acao, label, tone, confirmar }: { id: string; acao: string; label: string; tone?: "primary" | "danger" | "neutral"; confirmar?: string }) {
  return (
    <form action={marcarCobranca}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="acao" value={acao} />
      <QuickAction label={label} tone={tone} confirmar={confirmar} />
    </form>
  );
}

export function CobrancaRow({ c, hoje, mostrarProjeto = false }: { c: CobrancaLinha; hoje: string; mostrarProjeto?: boolean }) {
  const s = situacaoCobranca(c, hoje);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
      <div className="min-w-0 flex-1">
        {mostrarProjeto && (c.clients || c.projects) ? (
          <>
            <Link href={c.projects ? `/painel/projetos/${c.projects.id}` : `/painel/clientes/${c.clients?.id}`} className="font-semibold hover:underline">
              {c.clients?.empresa ?? c.projects?.clients?.empresa ?? "Cliente"}
            </Link>
            <p className="truncate text-sm text-graphite">
              {c.projects ? `${c.projects.titulo} · ` : ""}{c.descricao ?? "Cobrança"}
            </p>
          </>
        ) : (
          <p className="font-semibold">{c.descricao ?? "Cobrança"}</p>
        )}
        <p className="font-mono text-xs text-stone">
          vence {dataBR(c.vencimento)}
          {c.forma ? ` · ${FORMAS[c.forma as keyof typeof FORMAS]}` : ""}
          {c.pago_em ? ` · paga em ${dataBR(c.pago_em)}` : ""}
        </p>
      </div>
      <span className="w-28 text-right font-mono tabular-nums">{brl(c.valor)}</span>
      <SituacaoBadge s={s} />
      <div className="flex flex-wrap gap-2">
        {c.status !== "cancelado" && (
          <Link href={`/painel/financeiro/mensagens?cobranca=${c.id}`} className="inline-flex min-h-9 items-center border border-line px-3 text-sm font-semibold hover:bg-ink hover:text-paper">
            {c.status === "pendente" ? "Cobrar" : "Agradecer"}
          </Link>
        )}
        {c.status === "pendente" && <Acao id={c.id} acao="pagar" label="Recebi" tone="primary" />}
        {c.status !== "pendente" && <Acao id={c.id} acao="reabrir" label="Reabrir" />}
        {c.status === "pendente" && <Acao id={c.id} acao="cancelar" label="Cancelar" confirmar="Cancelar esta cobrança?" />}
        <form action={excluirCobranca}>
          <input type="hidden" name="id" value={c.id} />
          <QuickAction label="Excluir" tone="danger" confirmar="Excluir esta cobrança? Não dá para desfazer." />
        </form>
      </div>
    </li>
  );
}
