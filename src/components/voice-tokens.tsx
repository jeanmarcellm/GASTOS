"use client";

import { useActionState, useState } from "react";
import { createVoiceToken, type TokenState } from "@/app/actions/voice";
import { Icon } from "./icon";

export function CopyButton({ value, label = "Copiar" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* sem permissão de área de transferência: o texto continua visível para copiar à mão */
        }
      }}
      className="btn btn-soft h-9 flex-none px-3.5 text-[13px]"
    >
      <Icon name={copied ? "check" : "receipt"} size={15} weight={copied ? "bold" : "duotone"} />
      {copied ? "Copiado" : label}
    </button>
  );
}

/** Gera uma chave e mostra uma única vez. */
export function VoiceTokenCreator() {
  const [state, action, pending] = useActionState<TokenState, FormData>(createVoiceToken, null);

  if (state?.ok && state.token) {
    return (
      <div className="flex flex-col gap-2.5 rounded-sub bg-lime p-4 text-tile-ink">
        <span className="text-sm font-bold">Sua chave (aparece só agora, copie e cole no atalho):</span>
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 rounded-xl bg-white/60 px-3 py-2.5 text-[13px] break-all">{state.token}</code>
          <CopyButton value={state.token} />
        </div>
        <span className="text-xs">Se perder, é só revogar e gerar outra. Não compartilhe: quem tiver a chave consegue lançar gastos na sua conta.</span>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input name="name" maxLength={60} placeholder="Nome (ex.: iPhone, Android)" aria-label="Nome da chave" className="input h-11 max-w-[260px] flex-1" />
      <button type="submit" disabled={pending} className="btn btn-primary h-11">
        <Icon name="plus" size={15} weight="bold" />
        {pending ? "Gerando..." : "Gerar chave"}
      </button>
      {state?.error && (
        <p className="w-full text-sm font-medium text-neg" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
