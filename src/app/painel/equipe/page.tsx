import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, Drawer, Field, Select, Tag } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { convidarMembro, removerMembro } from "../actions";
import { dataBR } from "@/lib/financeiro";

export const metadata = { title: "Equipe" };

export default async function Equipe() {
  const { db, membro } = await requireMembro();
  const { data } = await db.from("team_members").select("user_id, nome, papel, created_at").order("created_at");
  const admin = membro.papel === "admin";

  return (
    <div className="space-y-6">
      <PageHeader title="Equipe" sub="Quem acessa o painel. O cadastro é só por convite." />
      {admin && (
        <Drawer label="Convidar pessoa">
          <ActionForm action={convidarMembro} submit="Enviar convite">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Nome" name="nome" required />
              <Field label="E-mail" name="email" type="email" required />
              <Select label="Acesso" name="papel" required options={{ membro: "Membro", admin: "Administrador" }} defaultValue="membro" />
            </div>
            <p className="text-sm text-graphite">A pessoa recebe um e-mail para criar a senha. Membros usam o CRM; administradores também convidam e removem pessoas.</p>
          </ActionForm>
        </Drawer>
      )}
      <ul>
        {(data ?? []).map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {m.nome}
                {m.user_id === membro.user_id && <span className="font-normal text-stone"> (você)</span>}
              </p>
              <p className="font-mono text-xs text-stone">desde {dataBR(m.created_at)}</p>
            </div>
            <Tag tone={m.papel === "admin" ? "blue" : "neutral"}>{m.papel === "admin" ? "Administrador" : "Membro"}</Tag>
            {admin && m.user_id !== membro.user_id && (
              <form action={removerMembro}>
                <input type="hidden" name="user_id" value={m.user_id} />
                <QuickAction label="Remover acesso" tone="danger" confirmar={`Remover o acesso de ${m.nome} ao painel?`} />
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
