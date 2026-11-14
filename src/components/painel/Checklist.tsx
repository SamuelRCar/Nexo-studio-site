import { ActionForm, QuickAction } from "./ActionForm";
import { Empty } from "./ui";
import { alternarTarefa, aplicarChecklist, criarTarefa, excluirTarefa } from "@/app/painel/actions";
import { inputCls } from "./ui";

export type Tarefa = { id: string; titulo: string; feito: boolean };

/** Checklist de entrega do projeto: marcar, adicionar, excluir, ou começar de um modelo pelo serviço. */
export function Checklist({ projectId, tarefas }: { projectId: string; tarefas: Tarefa[] }) {
  const feitas = tarefas.filter((t) => t.feito).length;
  const pct = tarefas.length ? Math.round((feitas / tarefas.length) * 100) : 0;
  return (
    <div>
      {tarefas.length === 0 ? (
        <Empty title="Sem tarefas ainda">
          Comece pelo modelo do serviço (briefing, design, publicação, treinamento…) e ajuste do seu jeito.
          <form action={aplicarChecklist} className="mt-4">
            <input type="hidden" name="project_id" value={projectId} />
            <QuickAction label="Usar checklist pronto" tone="primary" />
          </form>
        </Empty>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3">
            <div className="h-2 flex-1 bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da entrega">
              <div className="h-full bg-cobalt" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-sm tabular-nums">{feitas}/{tarefas.length}</span>
          </div>
          <ul>
            {tarefas.map((t) => (
              <li key={t.id} className="flex items-center gap-3 border-b border-line">
                <form action={alternarTarefa} className="flex min-h-12 min-w-0 flex-1 items-center">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="feito" value={String(!t.feito)} />
                  <button type="submit" className="flex min-h-12 w-full items-center gap-3 text-left" aria-pressed={t.feito}>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 text-xs ${t.feito ? "border-cobalt bg-cobalt text-white" : "border-ink"}`} aria-hidden="true">
                      {t.feito ? "✓" : ""}
                    </span>
                    <span className={t.feito ? "text-stone line-through" : ""}>{t.titulo}</span>
                  </button>
                </form>
                <form action={excluirTarefa}>
                  <input type="hidden" name="id" value={t.id} />
                  <QuickAction label="Remover" tone="danger" />
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
      <ActionForm action={criarTarefa} submit="Adicionar" className="mt-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="project_id" value={projectId} />
        <div className="min-w-[240px] flex-1 sm:max-w-[460px]">
          <label htmlFor="nova-tarefa" className="text-sm font-semibold">Nova tarefa</label>
          <input id="nova-tarefa" name="titulo" required maxLength={120} placeholder="Ex.: Receber as fotos do cliente" className={inputCls} />
        </div>
      </ActionForm>
    </div>
  );
}
