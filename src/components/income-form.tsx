import { updateIncome } from "@/app/actions/settings";
import { ActionForm } from "./action-form";
import { btnTile } from "./ui";

/** Renda mensal fixa num bloco pastel: campo branco translúcido e botão escuro. */
export function IncomeForm({ value, inline }: { value: number; inline?: boolean }) {
  return (
    <ActionForm
      action={updateIncome}
      submitLabel="Salvar"
      submitClassName={`${btnTile} ${inline ? "" : "w-full"}`}
      messageClassName="text-tile-ink"
      className={inline ? "flex flex-wrap items-center gap-2.5" : "flex flex-col gap-3"}
    >
      <label className={`relative ${inline ? "w-[220px] max-w-full" : ""}`}>
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold opacity-60">R$</span>
        <input
          name="monthly_income"
          required
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={value > 0 ? value.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : ""}
          className="input input-tile tnum h-[50px] pl-10 text-lg font-bold"
          aria-label="Renda mensal fixa"
        />
      </label>
    </ActionForm>
  );
}
