"use client";

import { useState } from "react";
import { addMovement } from "@/app/actions/investments";
import { amount as fmt } from "@/lib/format";
import { todayISO } from "@/lib/months";
import { ActionForm } from "./action-form";
import { Field, inputCls } from "./ui";

/** Aporte ou resgate de uma aplicação. No resgate, mostra o saldo e permite resgatar tudo. */
export function MovementForm({
  investmentId,
  kind,
  balance,
}: {
  investmentId: string;
  kind: "deposit" | "withdrawal";
  balance: number;
}) {
  const [value, setValue] = useState("");
  const isWithdrawal = kind === "withdrawal";

  return (
    <ActionForm
      action={addMovement.bind(null, investmentId)}
      submitLabel={isWithdrawal ? "Registrar resgate" : "Registrar aporte"}
      submitClassName="btn btn-primary mt-1 h-12 w-full"
    >
      <input type="hidden" name="kind" value={kind} />
      <div className="flex items-center justify-between rounded-sub bg-soft px-4 py-3 text-sm">
        <span className="text-muted">Saldo atual</span>
        <span className="tnum font-bold">R$ {fmt(balance)}</span>
      </div>
      <Field label={isWithdrawal ? "Valor do resgate" : "Valor do aporte"}>
        <div className="flex gap-2">
          <input
            name="amount"
            required
            autoFocus
            inputMode="decimal"
            placeholder="0,00"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={`${inputCls} tnum`}
          />
          {isWithdrawal && balance > 0 && (
            <button
              type="button"
              onClick={() => setValue(balance.toLocaleString("pt-BR", { minimumFractionDigits: 2 }))}
              className="btn btn-soft flex-none px-4 text-[13px]"
            >
              Resgatar tudo
            </button>
          )}
        </div>
      </Field>
      <Field label="Data">
        <input name="date" type="date" defaultValue={todayISO()} className={inputCls} />
      </Field>
      {isWithdrawal && (
        <p className="text-xs text-muted">O valor sai do saldo da aplicação e do total aportado.</p>
      )}
    </ActionForm>
  );
}
