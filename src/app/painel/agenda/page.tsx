import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Drawer, Empty, Field, Select, TextArea, Tag } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { criarEvento, excluirEvento } from "../actions";
import { brl, hojeISO } from "@/lib/financeiro";
import { TIPOS_EVENTO } from "@/lib/painel/schemas";

export const metadata = { title: "Agenda" };

type Item =
  | { kind: "evento"; id: string; dia: string; hora: string; titulo: string; tipo: string; sub?: string }
  | { kind: "cobranca"; id: string; dia: string; titulo: string; valor: string; projetoId?: string; clienteId?: string }
  | { kind: "entrega"; id: string; dia: string; titulo: string; sub?: string };

const tz = "America/Sao_Paulo";
const diaDe = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso));

export default async function Agenda() {
  const { db } = await requireMembro();
  const hoje = hojeISO();
  const ate = new Date(Date.parse(`${hoje}T12:00:00Z`) + 45 * 86_400_000).toISOString().slice(0, 10);

  const [ev, cob, ent, cli] = await Promise.all([
    db.from("events").select("id, titulo, tipo, inicio, fim, clients(empresa)").gte("inicio", `${hoje}T00:00:00-03:00`).lte("inicio", `${ate}T23:59:59-03:00`).order("inicio"),
    db.from("charges").select("id, descricao, vencimento, valor, projects(id, titulo), clients(id, empresa)").eq("status", "pendente").gte("vencimento", hoje).lte("vencimento", ate),
    db.from("projects").select("id, titulo, data_entrega, clients(empresa)").in("status", ["proposta", "em_andamento"]).gte("data_entrega", hoje).lte("data_entrega", ate),
    db.from("clients").select("id, empresa").order("empresa"),
  ]);

  const itens: Item[] = [
    ...(ev.data ?? []).map((e) => ({
      kind: "evento" as const,
      id: e.id,
      dia: diaDe(e.inicio),
      hora: new Date(e.inicio).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: tz }),
      titulo: e.titulo,
      tipo: e.tipo,
      sub: (e.clients as unknown as { empresa: string } | null)?.empresa,
    })),
    ...(cob.data ?? []).map((c) => {
      const pj = c.projects as unknown as { id: string; titulo: string } | null;
      const cl = c.clients as unknown as { id: string; empresa: string } | null;
      return { kind: "cobranca" as const, id: c.id, dia: c.vencimento, titulo: `${cl?.empresa ?? ""} · ${c.descricao ?? pj?.titulo ?? "Cobrança"}`, valor: c.valor, projetoId: pj?.id, clienteId: cl?.id };
    }),
    ...(ent.data ?? []).map((p) => ({
      kind: "entrega" as const,
      id: p.id,
      dia: p.data_entrega!,
      titulo: p.titulo,
      sub: (p.clients as unknown as { empresa: string } | null)?.empresa,
    })),
  ].sort((a, b) => (a.dia + ("hora" in a ? a.hora : "99")).localeCompare(b.dia + ("hora" in b ? b.hora : "99")));

  const porDia = new Map<string, Item[]>();
  itens.forEach((i) => porDia.set(i.dia, [...(porDia.get(i.dia) ?? []), i]));

  return (
    <div className="space-y-8">
      <PageHeader title="Agenda" sub="Reuniões, entregas e vencimentos dos próximos 45 dias." />
      <Drawer label="Marcar compromisso">
        <ActionForm action={criarEvento} submit="Salvar na agenda">
          <div className="grid gap-4 md:grid-cols-4">
            <Field label="Título" name="titulo" required className="md:col-span-2" />
            <Select label="Tipo" name="tipo" required options={TIPOS_EVENTO} defaultValue="reuniao" />
            <Select label="Cliente" name="client_id" options={(cli.data ?? []).map((c) => [c.id, c.empresa] as [string, string])} />
            <Field label="Dia" name="dia" type="date" required defaultValue={hoje} />
            <Field label="Início" name="hora_inicio" type="time" required defaultValue="09:00" />
            <Field label="Fim" name="hora_fim" type="time" />
            <TextArea label="Notas" name="notas" rows={2} className="md:col-span-4" />
          </div>
        </ActionForm>
      </Drawer>

      {porDia.size === 0 ? (
        <Empty title="Nada marcado nos próximos 45 dias">Compromissos, entregas previstas e vencimentos aparecem aqui juntos.</Empty>
      ) : (
        <ol className="space-y-6">
          {[...porDia.entries()].map(([dia, lista]) => {
            const d = new Date(`${dia}T12:00:00Z`);
            const ehHoje = dia === hoje;
            return (
              <li key={dia} className="grid gap-2 md:grid-cols-[160px_1fr]">
                <p className={`font-mono text-sm ${ehHoje ? "text-cobalt" : "text-graphite"}`}>
                  {ehHoje ? "Hoje · " : ""}
                  {d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" })}
                </p>
                <ul className="border-t border-ink">
                  {lista.map((i) => (
                    <li key={`${i.kind}-${i.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-3">
                      <span className="w-12 font-mono text-sm tabular-nums text-graphite">{i.kind === "evento" ? i.hora : "—"}</span>
                      <div className="min-w-0 flex-1">
                        {i.kind === "cobranca" ? (
                          <Link href={i.projetoId ? `/painel/projetos/${i.projetoId}` : `/painel/clientes/${i.clienteId}`} className="font-semibold hover:underline">{i.titulo}</Link>
                        ) : i.kind === "entrega" ? (
                          <Link href={`/painel/projetos/${i.id}`} className="font-semibold hover:underline">Entrega: {i.titulo}</Link>
                        ) : (
                          <p className="font-semibold">{i.titulo}</p>
                        )}
                        {"sub" in i && i.sub && <p className="text-sm text-graphite">{i.sub}</p>}
                      </div>
                      {i.kind === "evento" && <Tag>{TIPOS_EVENTO[i.tipo as keyof typeof TIPOS_EVENTO]}</Tag>}
                      {i.kind === "entrega" && <Tag tone="green">Entrega</Tag>}
                      {i.kind === "cobranca" && (
                        <>
                          <span className="font-mono tabular-nums">{brl(i.valor)}</span>
                          <Tag tone="blue">Vencimento</Tag>
                        </>
                      )}
                      {i.kind === "evento" && (
                        <form action={excluirEvento}>
                          <input type="hidden" name="id" value={i.id} />
                          <QuickAction label="Remover" tone="danger" confirmar="Remover este compromisso?" />
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
