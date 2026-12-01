"use client";

import { useOptimistic, useTransition } from "react";
import { deleteFixedExpense, endFixedExpense, markFixedPaid, unmarkFixedPaid, updateFixedAmount } from "@/app/actions/fixed";
import { amount, percent } from "@/lib/format";
import { ActionForm } from "./action-form";
import { ActionButton } from "./confirm-button";
import { DialogButton } from "./dialog";
import { Icon } from "./icon";
import { Empty, Field, Progress, StatTile, Tile, TileHead, inputCls } from "./ui";

export type FixedBoardItem = {
  id: string;
  description: string;
  dueDay: number;
  /** Valor cadastrado (usado ao marcar como pago). */
  baseAmount: number;
  /** Valor do mês (o pago, se já houver pagamento). */
  amount: number;
  paid: boolean;
  paymentId: string | null;
  category: string | null;
};

/**
 * Blocos de totais + lista de contas do mês. O toggle de pago é otimista:
 * totais e barra mudam na hora e o action roda em seguida.
 */
export function FixedBoard({
  items,
  ym,
  monthTitle,
  income,
}: {
  items: FixedBoardItem[];
  ym: string;
  monthTitle: string;
  income: number;
}) {
  const [list, setOptimistic] = useOptimistic(items, (state, change: { id: string; paid: boolean }) =>
    state.map((i) => (i.id === change.id ? { ...i, paid: change.paid } : i)),
  );
  const [, startTransition] = useTransition();

  const toggle = (item: FixedBoardItem) =>
    startTransition(async () => {
      setOptimistic({ id: item.id, paid: !item.paid });
      if (item.paid) {
        if (item.paymentId) await unmarkFixedPaid(item.paymentId);
      } else {
        await markFixedPaid(item.id, ym, item.baseAmount);
      }
    });

  const n = list.length;
  const total = list.reduce((a, i) => a + i.amount, 0);
  const paid = list.filter((i) => i.paid);
  const paidTotal = paid.reduce((a, i) => a + i.amount, 0);
  const pendingCount = n - paid.length;
  const share = income > 0 ? total / income : null;

  return (
    <>
      <StatTile tone="hero" icon="calendar-check" label="Total fixo do mês" value={amount(total)} hint={`${n} ${n === 1 ? "conta" : "contas"}`} />
      <StatTile tone="lime" icon="check-circle" label="Já pago" value={amount(paidTotal)} hint={`${paid.length} de ${n}`} />
      <StatTile
        tone="coral"
        icon="hourglass"
        label="Falta pagar"
        value={amount(total - paidTotal)}
        hint={pendingCount ? `${pendingCount} ${pendingCount === 1 ? "conta pendente" : "contas pendentes"}` : "Tudo pago"}
      />
      <StatTile
        tone="card"
        icon="scales"
        label="Peso na renda"
        value={share == null ? "—" : <span className={share > 0.5 ? "text-neg" : ""}>{percent(share)}</span>}
        hint="Ideal: até 50%"
      />

      <Tile span={3} className="flex flex-col gap-1.5 p-6">
        <TileHead
          title={`Contas de ${monthTitle}`}
          aside={total > 0 && <span className="text-[13px] text-muted">{percent(paidTotal / total)} pago · toque para marcar</span>}
        />
        {total > 0 && <Progress value={paidTotal / total} color="var(--pos)" className="mt-2.5 mb-2" />}
        {n ? (
          <ul>
            {list.map((item) => {
              const original = items.find((i) => i.id === item.id);
              const waiting = item.paid && !original?.paymentId;
              return (
                <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_32px] items-center gap-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => toggle(item)}
                    disabled={waiting}
                    aria-pressed={item.paid}
                    title={item.paid ? "Desmarcar pagamento" : "Marcar como pago"}
                    className="grid grid-cols-[32px_48px_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-left disabled:cursor-wait sm:grid-cols-[32px_48px_minmax(0,1fr)_110px_110px]"
                  >
                    {item.paid ? (
                      <Icon name="check-circle" size={26} weight="fill" className="text-pos" />
                    ) : (
                      <Icon name="circle" size={26} weight="regular" className="text-muted" />
                    )}
                    <span className="flex size-11 flex-col items-center justify-center rounded-[14px] bg-soft leading-none">
                      <span className="text-[10px] font-semibold text-muted">dia</span>
                      <span className="tnum text-base font-extrabold">{item.dueDay}</span>
                    </span>
                    <span className={`flex min-w-0 flex-col transition-opacity ${item.paid ? "opacity-55" : ""}`}>
                      <span className="truncate font-semibold">{item.description}</span>
                      <span className="truncate text-xs text-muted">{item.category ?? "Sem categoria"}</span>
                    </span>
                    <span className={`hidden text-[13px] font-semibold sm:block ${item.paid ? "text-pos" : "text-neg"}`}>
                      {item.paid ? "Pago" : "Pendente"}
                    </span>
                    <span className={`tnum text-right font-bold transition-opacity ${item.paid ? "opacity-55" : ""}`}>
                      {amount(item.amount)}
                    </span>
                  </button>
                  <DialogButton
                    title="Editar despesa fixa"
                    label={`Opções de ${item.description}`}
                    className="icon-btn"
                    trigger={<Icon name="dots-three" size={20} weight="bold" />}
                    maxWidth={420}
                  >
                    <p className="text-sm text-muted">
                      <strong className="text-ink">{item.description}</strong> · vence dia {item.dueDay}
                    </p>
                    <ActionForm action={updateFixedAmount.bind(null, item.id)} submitLabel="Salvar valor">
                      <Field label="Valor mensal">
                        <input
                          name="amount"
                          required
                          inputMode="decimal"
                          defaultValue={item.baseAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          className={`${inputCls} tnum`}
                        />
                      </Field>
                    </ActionForm>
                    <div className="grid grid-cols-2 gap-2.5 border-t border-line pt-4">
                      <ActionButton
                        action={endFixedExpense.bind(null, item.id, ym)}
                        confirm={`Encerrar "${item.description}"? Ela continua no histórico, mas deixa de contar a partir do mês seguinte.`}
                        className="btn btn-soft w-full"
                        formClassName="flex"
                      >
                        <Icon name="power" size={16} />
                        Encerrar
                      </ActionButton>
                      <ActionButton
                        action={deleteFixedExpense.bind(null, item.id)}
                        confirm={`Excluir "${item.description}" e todo o histórico de pagamentos?`}
                        className="btn btn-danger w-full"
                        formClassName="flex"
                      >
                        <Icon name="trash" size={16} weight="regular" />
                        Excluir
                      </ActionButton>
                    </div>
                  </DialogButton>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty className="mt-2">Nenhuma despesa fixa para este mês. Cadastre ao lado.</Empty>
        )}
      </Tile>
    </>
  );
}
