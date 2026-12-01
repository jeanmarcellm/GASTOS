"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useDialog } from "./dialog";
import { btnDanger } from "./ui";

function Submit({ children, className, title }: { children: ReactNode; className: string; title?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} title={title} aria-label={title}>
      {children}
    </button>
  );
}

/**
 * Botão que dispara uma server action, pedindo confirmação quando `confirm` é informado.
 * Dentro de um diálogo, fecha o diálogo depois da ação.
 */
export function ActionButton({
  action,
  children,
  confirm,
  title,
  className = btnDanger,
  formClassName = "inline-flex",
}: {
  action: () => Promise<void>;
  children: ReactNode;
  confirm?: string;
  title?: string;
  className?: string;
  formClassName?: string;
}) {
  const dialog = useDialog();
  return (
    <form
      action={async () => {
        await action();
        dialog?.close();
      }}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={formClassName}
    >
      <Submit className={className} title={title}>
        {children}
      </Submit>
    </form>
  );
}
