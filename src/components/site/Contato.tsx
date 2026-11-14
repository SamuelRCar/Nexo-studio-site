"use client";

import { useActionState, useEffect, useState } from "react";
import { enviarLead, type LeadState } from "@/app/(site)/actions";
import { TIPOS_PROJETO } from "@/lib/leads";
import { site, whatsappLink } from "@/lib/site";

const field =
  "mt-2 block min-h-12 w-full border border-line bg-white px-4 text-ink outline-none transition-colors focus:border-cobalt aria-[invalid=true]:border-alert";

export function Contato() {
  const [state, action, pending] = useActionState<LeadState, FormData>(enviarLead, { status: "idle" });
  const [iniciado, setIniciado] = useState("");
  useEffect(() => setIniciado(String(Date.now())), []);

  const err = state.status === "erro" ? state.errors : {};

  return (
    <section id="contato" className="scroll-mt-20 flex flex-col justify-center py-20 md:min-h-svh md:py-24" aria-labelledby="contato-titulo">
      <div className="wrap">
        <header className="grid grid-cols-12 gap-x-6 gap-y-3 border-t border-ink pt-6">
          <p data-reveal className="label col-span-12 md:col-span-3">06 / Contato</p>
          <div className="col-span-12 md:col-span-9">
            <h2 id="contato-titulo" data-reveal="mask" className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[48px]">
              <span>Pedido de orçamento</span>
            </h2>
            <p className="mt-4 max-w-[560px] text-lg leading-relaxed text-graphite">
              Três campos e pronto. Respondemos pelo WhatsApp com as próximas perguntas.
            </p>
          </div>
        </header>

        <div className="mt-12 grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 md:col-span-7 md:col-start-4 lg:col-span-6 lg:col-start-4">
            {state.status === "ok" ? (
              <div className="border border-ok bg-white p-6 md:p-8" role="status">
                <p className="text-2xl font-bold">
                  Pedido recebido{state.nome ? `, ${state.nome}` : ""}.
                </p>
                <p className="mt-2 leading-relaxed text-graphite">
                  Vamos chamar você no WhatsApp informado. Se preferir adiantar, mande uma mensagem agora.
                </p>
                <a href={whatsappLink()} target="_blank" rel="noopener" className="btn btn-ghost mt-6">
                  Chamar no WhatsApp
                </a>
              </div>
            ) : (
              <form action={action} noValidate className="space-y-6">
                <input type="hidden" name="iniciado_em" value={iniciado} />
                <div className="absolute -left-[9999px] h-0 overflow-hidden" aria-hidden="true">
                  <label>
                    Site da empresa
                    <input type="text" name="empresa_site" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>

                <div>
                  <label htmlFor="f-nome" className="font-semibold">Nome</label>
                  <input
                    id="f-nome"
                    name="nome"
                    autoComplete="name"
                    required
                    maxLength={80}
                    aria-invalid={!!err.nome}
                    aria-describedby={err.nome ? "e-nome" : undefined}
                    className={field}
                  />
                  {err.nome && <p id="e-nome" className="mt-2 text-sm text-alert">{err.nome}</p>}
                </div>

                <div>
                  <label htmlFor="f-zap" className="font-semibold">WhatsApp com DDD</label>
                  <input
                    id="f-zap"
                    name="whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    aria-invalid={!!err.whatsapp}
                    aria-describedby={err.whatsapp ? "e-zap" : undefined}
                    className={field}
                  />
                  {err.whatsapp && <p id="e-zap" className="mt-2 text-sm text-alert">{err.whatsapp}</p>}
                </div>

                <div>
                  <label htmlFor="f-tipo" className="font-semibold">O que você precisa</label>
                  <select
                    id="f-tipo"
                    name="tipo"
                    required
                    defaultValue=""
                    aria-invalid={!!err.tipo}
                    aria-describedby={err.tipo ? "e-tipo" : undefined}
                    className={`${field} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22><path d=%22M1 1l5 5 5-5%22 fill=%22none%22 stroke=%22%23111%22 stroke-width=%221.5%22/></svg>')] bg-[right_16px_center] bg-no-repeat pr-10`}
                  >
                    <option value="" disabled>Escolha uma opção</option>
                    {Object.entries(TIPOS_PROJETO).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                  {err.tipo && <p id="e-tipo" className="mt-2 text-sm text-alert">{err.tipo}</p>}
                </div>

                <div>
                  <label htmlFor="f-msg" className="font-semibold">
                    Conte em uma frase <span className="font-normal text-stone">(opcional)</span>
                  </label>
                  <textarea
                    id="f-msg"
                    name="mensagem"
                    rows={3}
                    maxLength={1000}
                    aria-invalid={!!err.mensagem}
                    className={`${field} py-3`}
                  />
                  {err.mensagem && <p className="mt-2 text-sm text-alert">{err.mensagem}</p>}
                </div>

                {state.status === "erro" && state.mensagem && (
                  <p className="border-l-2 border-alert pl-4 text-graphite" role="alert">{state.mensagem}</p>
                )}

                <div className="flex flex-col items-start gap-4">
                  <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
                    {pending ? "Enviando…" : "Enviar pedido de orçamento"}
                  </button>
                  <p className="text-sm text-stone">
                    Usamos seus dados só para responder. <a href="/privacidade" className="underline">Privacidade</a>
                  </p>
                </div>
              </form>
            )}
          </div>

          <aside className="col-span-12 border-t border-line pt-6 md:col-span-3 md:col-start-1 md:row-start-1 md:border-t-0 md:pt-0">
            <p className="label">Prefere conversar?</p>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener"
              className="mt-2 inline-block text-xl font-bold link-draw"
            >
              {site.whatsappLabel}
            </a>
            <p className="mt-2 text-sm text-graphite">Mande uma mensagem e respondemos por lá.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
