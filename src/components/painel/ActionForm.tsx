"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/painel/actions";

type Props = {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submit: string;
  className?: string;
  /** limpa o formulário e fecha o <details> pai depois de salvar */
  resetOnSuccess?: boolean;
};

export function ActionForm({ action, children, submit, className, resetOnSuccess = true }: Props) {
  const [state, run] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) {
      ref.current?.reset();
      ref.current?.closest("details")?.removeAttribute("open");
    }
  }, [state, resetOnSuccess]);

  return (
    <form ref={ref} action={run} className={className ?? "space-y-4"}>
      {children}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <Submit label={submit} />
        {state.erro && (
          <p className="text-sm text-alert" role="alert">
            {state.erro}
          </p>
        )}
        {state.ok && !resetOnSuccess && (
          <p className="text-sm text-ok" role="status" key={state.n}>
            Salvo.
          </p>
        )}
      </div>
    </form>
  );
}

export function Submit({ label, variant = "primary" }: { label: string; variant?: "primary" | "ghost" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`btn ${variant === "primary" ? "btn-primary" : "btn-ghost"} min-h-11 px-5 text-[15px] disabled:opacity-60`}
    >
      {pending ? "Salvando…" : label}
    </button>
  );
}

/** Botão de ação rápida (pagar, excluir…). `confirmar` pede confirmação antes. */
export function QuickAction({
  label,
  confirmar,
  tone = "neutral",
}: {
  label: string;
  confirmar?: string;
  tone?: "neutral" | "danger" | "primary";
}) {
  const { pending } = useFormStatus();
  const color =
    tone === "danger"
      ? "text-alert hover:bg-alert hover:text-white border-line"
      : tone === "primary"
        ? "text-cobalt hover:bg-cobalt hover:text-white border-cobalt"
        : "text-ink hover:bg-ink hover:text-paper border-line";
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
      className={`inline-flex min-h-9 items-center border px-3 text-sm font-semibold transition-colors disabled:opacity-50 ${color}`}
    >
      {pending ? "…" : label}
    </button>
  );
}
