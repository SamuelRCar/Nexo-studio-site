import { PageHeader, Field } from "@/components/painel/ui";
import { ActionForm } from "@/components/painel/ActionForm";
import { definirSenha } from "../actions";

export const metadata = { title: "Senha" };

export default function Senha() {
  return (
    <div className="max-w-[480px] space-y-6">
      <PageHeader title="Criar senha" sub="Use pelo menos 10 caracteres. Uma frase curta é mais fácil de lembrar e difícil de adivinhar." />
      <ActionForm action={definirSenha} submit="Salvar senha" resetOnSuccess={false}>
        <div className="space-y-4">
          <Field label="Nova senha" name="senha" type="password" required />
          <Field label="Repita a senha" name="confirma" type="password" required />
        </div>
      </ActionForm>
    </div>
  );
}
