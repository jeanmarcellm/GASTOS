"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/types";
import { useDialog } from "./dialog";
import { btnPrimary } from "./ui";

type Props = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel?: string;
  submitClassName?: string;
  className?: string;
  /** Classe do texto das mensagens (sobre blocos pastel, use texto escuro). */
  messageClassName?: string;
  onSuccess?: () => void;
};

/**
 * Formulário ligado a uma server action, com estado de envio e mensagens.
 * Dentro de um diálogo, fecha o diálogo ao salvar com sucesso.
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Salvar",
  submitClassName = `${btnPrimary} w-full`,
  className = "flex flex-col gap-3.5",
  messageClassName = "",
  onSuccess,
}: Props) {
  const dialog = useDialog();
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result?.ok) {
      onSuccess?.();
      dialog?.close();
    }
    return result;
  }, null);

  return (
    <form action={formAction} className={className}>
      {children}
      <button type="submit" className={submitClassName} disabled={pending}>
        {pending ? "Salvando..." : submitLabel}
      </button>
      {state?.error && (
        <p className={`text-sm font-medium ${messageClassName || "text-neg"}`} role="alert">
          {state.error}
        </p>
      )}
      {state?.ok && state.message && <p className={`text-sm font-medium ${messageClassName || "text-pos"}`}>{state.message}</p>}
    </form>
  );
}
