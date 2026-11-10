"use client";

import { useActionState, useState } from "react";
import { entrar, esqueciSenha, type LoginState } from "./actions";

const input =
  "mt-2 block min-h-12 w-full border border-line bg-white px-4 outline-none transition-colors focus:border-cobalt";

export function LoginForm({ volta }: { volta: string }) {
  const [modo, setModo] = useState<"entrar" | "esqueci">("entrar");
  const [loginState, loginAction, loginPending] = useActionState<LoginState, FormData>(entrar, {});
  const [resetState, resetAction, resetPending] = useActionState<LoginState, FormData>(esqueciSenha, {});

  if (modo === "esqueci") {
    return (
      <form action={resetAction} className="mt-8 space-y-5">
        <div>
          <label htmlFor="r-email" className="font-semibold">E-mail</label>
          <input id="r-email" name="email" type="email" autoComplete="email" required className={input} />
        </div>
        {resetState.erro && <p className="text-sm text-alert" role="alert">{resetState.erro}</p>}
        {resetState.aviso && <p className="text-sm text-ok" role="status">{resetState.aviso}</p>}
        <button className="btn btn-primary w-full disabled:opacity-60" disabled={resetPending}>
          {resetPending ? "Enviando…" : "Enviar link de nova senha"}
        </button>
        <button type="button" onClick={() => setModo("entrar")} className="min-h-11 text-sm text-graphite underline">
          Voltar para o login
        </button>
      </form>
    );
  }

  return (
    <form action={loginAction} className="mt-8 space-y-5">
      <input type="hidden" name="volta" value={volta} />
      <div>
        <label htmlFor="l-email" className="font-semibold">E-mail</label>
        <input id="l-email" name="email" type="email" autoComplete="email" required className={input} />
      </div>
      <div>
        <label htmlFor="l-senha" className="font-semibold">Senha</label>
        <input
          id="l-senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          className={input}
        />
      </div>
      {loginState.erro && <p className="text-sm text-alert" role="alert">{loginState.erro}</p>}
      <button className="btn btn-primary w-full disabled:opacity-60" disabled={loginPending}>
        {loginPending ? "Entrando…" : "Entrar no painel"}
      </button>
      <button type="button" onClick={() => setModo("esqueci")} className="min-h-11 text-sm text-graphite underline">
        Esqueci a senha
      </button>
    </form>
  );
}
