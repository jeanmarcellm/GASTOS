import type { Metadata } from "next";
import { createFixedExpense, reactivateFixedExpense } from "@/app/actions/fixed";
import { ActionForm } from "@/components/action-form";
import { ActionButton } from "@/components/confirm-button";
import { FixedBoard } from "@/components/fixed-board";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { Field, Tile, TileGrid, inputCls } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { isFixedActiveIn, monthSummary } from "@/lib/finance";
import { amount } from "@/lib/format";
import { monthLabel, monthName, parseMonth, toYm } from "@/lib/months";

export const metadata: Metadata = { title: "Despesas fixas" };

export default async function FixedExpensesPage({ searchParams }: PageProps<"/despesas-fixas">) {
  const ym = parseMonth((await searchParams).mes);
  const data = await loadFinance(ym, 0);
  const s = monthSummary(data, ym);
  const catName = new Map(data.categories.map((c) => [c.id, c.name]));
  const ended = data.fixed.filter((fe) => fe.end_month && !isFixedActiveIn(fe, ym) && toYm(fe.end_month) < ym);

  const items = s.fixedItems.map((f) => ({
    id: f.expense.id,
    description: f.expense.description,
    dueDay: f.expense.due_day,
    baseAmount: f.expense.amount,
    amount: f.amount,
    paid: f.paid,
    paymentId: f.paymentId,
    category: catName.get(f.expense.category_id ?? "") ?? null,
  }));

  return (
    <>
      <PageHeader
        title="Despesas fixas"
        subtitle="Contas que se repetem todo mês: aluguel, condomínio, internet, academia..."
        month={{ ym, basePath: "/despesas-fixas" }}
      />

      <TileGrid>
        <FixedBoard items={items} ym={ym} monthTitle={monthName(ym)} income={s.income} />

        <div className="flex min-w-0 flex-col gap-3.5 self-start">
          <Tile className="flex flex-col gap-3.5 p-6">
            <h2 className="tile-title">Nova despesa fixa</h2>
            <ActionForm action={createFixedExpense} submitLabel="Cadastrar" submitClassName="btn btn-primary mt-1 h-12 w-full">
              <Field label="Descrição">
                <input name="description" required maxLength={120} className={inputCls} placeholder="Ex.: Aluguel" />
              </Field>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Valor">
                  <input name="amount" required inputMode="decimal" className={`${inputCls} tnum`} placeholder="0,00" />
                </Field>
                <Field label="Vence dia">
                  <input name="due_day" type="number" min={1} max={31} required defaultValue={10} className={inputCls} />
                </Field>
              </div>
              <Field label="Categoria">
                <select name="category_id" className={inputCls} defaultValue="">
                  <option value="">Sem categoria</option>
                  {data.categories
                    .filter((c) => c.kind === "expense")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="A partir de">
                <input name="start_month" type="month" required defaultValue={ym} className={inputCls} />
              </Field>
            </ActionForm>
          </Tile>

          {ended.length > 0 && (
            <Tile className="flex flex-col gap-1 p-6">
              <h2 className="tile-title mb-2">Encerradas</h2>
              {ended.map((fe) => (
                <div key={fe.id} className="flex items-center gap-3 border-t border-line py-2.5">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{fe.description}</span>
                    <span className="text-xs text-muted">
                      {amount(fe.amount)} · até {monthLabel(toYm(fe.end_month!))}
                    </span>
                  </div>
                  <ActionButton action={reactivateFixedExpense.bind(null, fe.id)} title="Reativar" className="icon-btn">
                    <Icon name="arrow-counter-clockwise" size={18} />
                  </ActionButton>
                </div>
              ))}
            </Tile>
          )}
        </div>
      </TileGrid>
    </>
  );
}
