"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icon";

type DialogCtx = { close: () => void };
const DialogContext = createContext<DialogCtx | null>(null);

/** Dentro de um diálogo, permite fechá-lo (ex.: depois de salvar). */
export const useDialog = () => useContext(DialogContext);

/**
 * Painel modal: overlay `--overlay`, raio 30, padding 28, até 92vh com rolagem.
 * Fecha clicando fora, no X ou com Esc.
 */
export function Dialog({
  title,
  onClose,
  children,
  maxWidth = 520,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: number;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panelRef.current?.querySelector<HTMLElement>("[autofocus], input:not([type=hidden]), select, textarea");
    (first ?? panelRef.current)?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <DialogContext.Provider value={{ close: onClose }}>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-overlay p-3 sm:items-center sm:p-5"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="max-h-[92vh] w-full overflow-auto rounded-panel bg-card p-6 text-ink sm:p-7"
          style={{ maxWidth }}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-none items-center justify-between gap-4">
              <h2 id={titleId} className="font-display text-2xl leading-none font-extrabold tracking-[-0.01em]">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex size-10 flex-none items-center justify-center rounded-xl bg-soft hover:opacity-80"
                aria-label="Fechar"
              >
                <Icon name="x" size={18} weight="regular" />
              </button>
            </div>
            {children}
          </div>
        </div>
      </div>
    </DialogContext.Provider>,
    document.body,
  );
}

/** Botão que abre um diálogo com o conteúdo `children` (pode ser renderizado no servidor). */
export function DialogButton({
  title,
  trigger,
  className,
  label,
  style,
  maxWidth,
  children,
}: {
  title: ReactNode;
  trigger: ReactNode;
  className?: string;
  /** aria-label/title do botão quando ele só tem ícone. */
  label?: string;
  style?: React.CSSProperties;
  maxWidth?: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} style={style} onClick={() => setOpen(true)} aria-label={label} title={label}>
        {trigger}
      </button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)} maxWidth={maxWidth}>
          {children}
        </Dialog>
      )}
    </>
  );
}
