"use client";

import Link from "next/link";
import { createContext, useActionState, useCallback, useContext, useEffect, useState } from "react";
import { createTransaction } from "@/app/actions/transactions";
import { money, parseAmount } from "@/lib/format";
import { todayISO } from "@/lib/months";
import type { ActionState, Category, CreditCard, PaymentMethod } from "@/lib/types";
import { Dialog } from "./dialog";
import { Icon } from "./icon";
import { catColor, catIcon } from "./palette";
import { Field, btnPrimary, inputCls } from "./ui";

type Preset = { kind?: "expense" | "income"; method?: PaymentMethod };
type Ctx = { open: (preset?: Preset) => void; toast: (message: string) => void };

const NewTransactionContext = createContext<Ctx | null>(null);

export const useNewTransaction = () => {
  const ctx = useContext(NewTransactionContext);
  if (!ctx) throw new Error("useNewTransaction precisa do NewTransactionProvider");
  return ctx;
};

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "pix", label: "Pix" },
  { value: "debit", label: "Débito" },
  { value: "cash", label: "Dinheiro" },
  { value: "credit_card", label: "Cartão de crédito" },
  { value: "boleto", label: "Boleto" },
];

/** Provider do modal global de novo lançamento (fica no layout logado). */
export function NewTransactionProvider({
  categories,
  cards,
  children,
}: {
  categories: Category[];
  cards: CreditCard[];
  children: React.ReactNode;
}) {
  const [modal, setModal] = useState<{ preset: Preset; key: number } | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; key: number } | null>(null);

  const open = useCallback((preset: Preset = {}) => setModal({ preset, key: Date.now() }), []);
  const toast = useCallback((text: string) => setToastMsg({ text, key: Date.now() }), []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  return (
    <NewTransactionContext.Provider value={{ open, toast }}>
      {children}
      {modal && (
        <TransactionModal
          key={modal.key}
          preset={modal.preset}
          categories={categories}
          cards={cards}
          onClose={() => setModal(null)}
          onDone={(msg) => {
            setModal(null);
            toast(msg);
          }}
        />
      )}
      {toastMsg && (
        <div
          key={toastMsg.key}
          role="status"
          className="fixed bottom-28 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-hero px-5 py-3 text-sm font-semibold text-hero-ink lg:bottom-8"
        >
          {toastMsg.text}
        </div>
      )}
    </NewTransactionContext.Provider>
  );
}

/** Botão primário "Novo lançamento" do header. */
export function NewTransactionButton({
  preset,
  label = "Novo lançamento",
  className = "",
  variant = "primary",
}: {
  preset?: Preset;
  label?: string;
  className?: string;
  variant?: "primary" | "soft";
}) {
  const { open } = useNewTransaction();
  const base = variant === "soft" ? "btn btn-soft h-9 px-3.5 text-[13px]" : `${btnPrimary} h-auto py-[13px]`;
  return (
    <button type="button" onClick={() => open(preset)} className={`${base} ${className}`}>
      <Icon name="plus" size={16} weight="bold" />
      {label}
    </button>
  );
}

function TransactionModal({
  preset,
  categories,
  cards,
  onClose,
  onDone,
}: {
  preset: Preset;
  categories: Category[];
  cards: CreditCard[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [kind, setKind] = useState<"expense" | "income">(preset.kind ?? "expense");
  const [method, setMethod] = useState<PaymentMethod>(preset.method === "credit_card" && !cards.length ? "pix" : (preset.method ?? "pix"));
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [installments, setInstallments] = useState(1);

  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const result = await createTransaction(prev, fd);
    if (result?.ok) onDone(result.message ?? "Lançamento registrado.");
    return result;
  }, null);

  const isGasto = kind === "expense";
  const isCard = isGasto && method === "credit_card";
  const cats = categories.filter((c) => c.kind === kind);
  const perInstallment = parseAmount(amount) / installments;

  const switchKind = (k: "expense" | "income") => {
    setKind(k);
    setCategoryId("");
  };

  return (
    <Dialog title="Novo lançamento" onClose={onClose}>
      <form action={action} className="flex flex-col gap-4 [&>*]:flex-none">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="category_id" value={categoryId} />
        <input type="hidden" name="payment_method" value={isGasto ? method : "transfer"} />

        <Link
          href="/voz?ouvir=1"
          onClick={onClose}
          className="-mt-1 flex items-center gap-1.5 self-start text-[13px] font-bold text-muted hover:text-ink"
        >
          <Icon name="microphone" size={16} />
          Falar em vez de digitar
        </Link>

        <div className="grid grid-cols-2 gap-1 rounded-full bg-soft p-1" role="group" aria-label="Tipo de lançamento">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => switchKind(k)}
              className="seg-opt py-2.5 text-sm"
            >
              {k === "expense" ? "Gasto" : "Receita extra"}
            </button>
          ))}
        </div>

        <label className="flex items-baseline gap-2 border-b-2 border-line pt-1.5 pb-2.5 focus-within:border-ink">
          <span className="font-display text-[28px] leading-none font-bold text-muted">R$</span>
          <input
            name="amount"
            required
            inputMode="decimal"
            autoFocus
            placeholder="0,00"
            aria-label="Valor"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="num w-full min-w-0 flex-1 bg-transparent text-[44px] outline-none focus-visible:outline-none"
          />
        </label>

        <input
          name="description"
          required
          maxLength={120}
          aria-label="Descrição"
          placeholder={isGasto ? "Ex.: Mercado do mês" : "Ex.: Freela site"}
          className={`${inputCls} h-12`}
        />

        <div className="flex flex-col gap-2">
          <span className="field-label mb-0">Categoria</span>
          {cats.length ? (
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => {
                const selected = categoryId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategoryId(selected ? "" : c.id)}
                    className="chip px-3 text-tile-ink"
                    style={{ background: catColor(c.color, c.name), borderColor: selected ? "var(--ink)" : "transparent" }}
                  >
                    <Icon name={catIcon(c.name)} size={15} />
                    {c.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-sm text-muted">Nenhuma categoria cadastrada.</span>
          )}
        </div>

        {isGasto && (
          <div className="flex flex-col gap-2">
            <span className="field-label mb-0">Forma de pagamento</span>
            <div className="flex flex-wrap gap-2">
              {METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={method === m.value}
                  disabled={m.value === "credit_card" && !cards.length}
                  title={m.value === "credit_card" && !cards.length ? "Cadastre um cartão em Cartões" : undefined}
                  onClick={() => setMethod(m.value)}
                  className="chip"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isCard && (
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Cartão">
              <select name="credit_card_id" required className={inputCls}>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Parcelas">
              <select
                name="installments"
                className={inputCls}
                value={installments}
                onChange={(e) => setInstallments(Number(e.target.value))}
              >
                {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? "À vista" : `${n}x${perInstallment > 0 ? ` de ${money(perInstallment)}` : ""}`}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Data">
            <input name="date" type="date" required defaultValue={todayISO()} className={inputCls} />
          </Field>
          <Field label="Observações">
            <input name="notes" maxLength={300} placeholder="Opcional" className={inputCls} />
          </Field>
        </div>

        {state?.error && (
          <p className="text-sm font-medium text-neg" role="alert">
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${btnPrimary} mt-1 h-[54px] w-full text-[15px]`}>
          {pending ? "Salvando..." : isGasto ? "Registrar gasto" : "Registrar receita"}
        </button>
      </form>
    </Dialog>
  );
}
