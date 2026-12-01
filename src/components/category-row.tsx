"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteCategory, updateCategory } from "@/app/actions/settings";
import type { Category } from "@/lib/types";
import { ActionButton } from "./confirm-button";
import { Icon } from "./icon";
import { PASTELS, PASTEL_LABELS, catIcon, pastelKey } from "./palette";

const fieldCls = "input h-[42px] rounded-xl";

/**
 * Linha editável de categoria de despesa. Salva sozinha: ao trocar a cor ou o tipo,
 * e ao sair de um campo de texto alterado (ou Enter).
 */
export function CategoryRow({ category }: { category: Category }) {
  const formRef = useRef<HTMLFormElement>(null);
  const colorRef = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState(updateCategory.bind(null, category.id), null);
  const [color, setColor] = useState(pastelKey(category.color, category.name));
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const submit = () => formRef.current?.requestSubmit();
  const submitIfChanged = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.currentTarget.value !== e.currentTarget.defaultValue) submit();
  };

  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPickerOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickerOpen]);

  const pick = (key: (typeof PASTELS)[number]) => {
    setColor(key);
    setPickerOpen(false);
    if (colorRef.current) colorRef.current.value = key;
    submit();
  };

  return (
    <li className="border-t border-line py-2">
      <div className="grid grid-cols-[44px_minmax(0,1fr)_minmax(0,1fr)_36px] items-center gap-2.5 md:grid-cols-[44px_minmax(0,1fr)_160px_140px_36px]">
        <form ref={formRef} action={action} className="contents">
          <input ref={colorRef} type="hidden" name="color" defaultValue={color} />
          <div ref={pickerRef} className="relative">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              aria-label={`Cor de ${category.name}`}
              aria-expanded={pickerOpen}
              title="Trocar cor"
              className="flex size-11 items-center justify-center rounded-[14px] text-tile-ink transition-transform hover:scale-105"
              style={{ background: `var(--${color})` }}
            >
              <Icon name={catIcon(category.name)} size={20} />
            </button>
            {pickerOpen && (
              <div className="absolute top-full left-0 z-20 mt-2 flex w-max gap-1.5 rounded-sub bg-card p-2.5 ring-1 ring-line">
                {PASTELS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => pick(p)}
                    title={PASTEL_LABELS[p]}
                    aria-label={PASTEL_LABELS[p]}
                    aria-pressed={p === color}
                    className="size-8 rounded-full ring-ink ring-offset-2 ring-offset-card aria-pressed:ring-2"
                    style={{ background: `var(--${p})` }}
                  />
                ))}
              </div>
            )}
          </div>
          <input
            name="name"
            defaultValue={category.name}
            required
            maxLength={60}
            aria-label="Nome"
            onBlur={submitIfChanged}
            className={`${fieldCls} col-span-2 font-semibold md:col-span-1`}
          />
          <select
            name="nature"
            defaultValue={category.nature ?? "lifestyle"}
            aria-label="Tipo"
            onChange={submit}
            className={`${fieldCls} col-start-2 row-start-2 text-[13px] font-semibold md:col-start-auto md:row-start-auto`}
          >
            <option value="essential">Necessidade</option>
            <option value="lifestyle">Estilo de vida</option>
          </select>
          <input
            name="monthly_budget"
            inputMode="decimal"
            defaultValue={category.monthly_budget ? category.monthly_budget.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : ""}
            placeholder="Limite/mês"
            aria-label="Limite mensal"
            onBlur={submitIfChanged}
            className={`${fieldCls} tnum col-start-3 row-start-2 md:col-start-auto md:row-start-auto`}
          />
        </form>
        <ActionButton
          action={deleteCategory.bind(null, category.id)}
          confirm={`Excluir a categoria "${category.name}"? Os lançamentos dela ficarão sem categoria.`}
          title="Excluir"
          className="icon-btn icon-btn-danger size-9"
          formClassName="col-start-4 row-start-1 inline-flex md:col-start-auto md:row-start-auto"
        >
          <Icon name="trash" size={17} weight="regular" />
        </ActionButton>
      </div>
      {(pending || state?.error) && (
        <p className={`mt-1 pl-[54px] text-xs ${state?.error && !pending ? "text-neg" : "text-muted"}`} role={state?.error ? "alert" : undefined}>
          {pending ? "Salvando..." : state?.error}
        </p>
      )}
    </li>
  );
}
