import { deleteTransaction } from "@/app/actions/transactions";
import { PAYMENT_METHODS, amount, formatDate } from "@/lib/format";
import type { Category, CreditCard, Transaction } from "@/lib/types";
import { ActionButton } from "./confirm-button";
import { Icon } from "./icon";
import { catColor, catIcon } from "./palette";
import { Empty, IconBox, Sq } from "./ui";

type Maps = { cats: Map<string, Category>; cards: Map<string, CreditCard> };

const maps = (categories: Category[], cards: CreditCard[] = []): Maps => ({
  cats: new Map(categories.map((c) => [c.id, c])),
  cards: new Map(cards.map((c) => [c.id, c])),
});

function describe(t: Transaction, m: Maps) {
  const cat = t.category_id ? m.cats.get(t.category_id) : undefined;
  const card = t.credit_card_id ? m.cards.get(t.credit_card_id) : undefined;
  const income = t.kind === "income";
  return {
    cat,
    income,
    color: cat ? catColor(cat.color, cat.name) : "var(--soft)",
    icon: cat ? catIcon(cat.name) : income ? "coins" : "tag",
    method: card ? card.name : income ? "Receita" : PAYMENT_METHODS[t.payment_method],
    value: `${income ? "+" : ""}${amount(t.amount)}`,
    installment: t.installments_total > 1 ? `${t.installment_number}/${t.installments_total}` : null,
  } as const;
}

function RemoveButton({ t }: { t: Transaction }) {
  const group = t.installments_total > 1;
  return (
    <ActionButton
      action={deleteTransaction.bind(null, t.id, group)}
      confirm={group ? `Excluir a compra "${t.description}" e todas as ${t.installments_total} parcelas?` : `Excluir "${t.description}"?`}
      title="Excluir"
    >
      <Icon name="trash" size={17} weight="regular" />
    </ActionButton>
  );
}

const InstallmentPill = ({ label }: { label: string }) => <span className="pill tnum bg-soft font-semibold text-ink">{label}</span>;

/** Lista completa (Lançamentos): ícone, descrição + data, categoria, forma, valor, lixeira. */
export function TransactionRows({
  rows,
  categories,
  cards,
  emptyText,
}: {
  rows: Transaction[];
  categories: Category[];
  cards?: CreditCard[];
  emptyText: string;
}) {
  if (!rows.length) return <Empty>{emptyText}</Empty>;
  const m = maps(categories, cards);
  return (
    <div>
      {rows.map((t) => {
        const d = describe(t, m);
        return (
          <div
            key={t.id}
            className="grid grid-cols-[44px_minmax(0,1fr)_auto_32px] items-center gap-3.5 border-t border-line py-2 md:grid-cols-[44px_minmax(0,1fr)_140px_100px_110px_32px]"
          >
            <IconBox icon={d.icon} color={d.color} size={44} iconSize={20} radius={14} />
            <div className="flex min-w-0 flex-col">
              <span className="flex min-w-0 items-center gap-2 font-semibold">
                <span className="truncate">{t.description}</span>
                {d.installment && <InstallmentPill label={d.installment} />}
              </span>
              <span className="truncate text-xs text-muted">
                {formatDate(t.date)}
                <span className="md:hidden">
                  {d.cat && ` · ${d.cat.name}`} · {d.method}
                </span>
                {t.notes && <span className="hidden md:inline"> · {t.notes}</span>}
              </span>
            </div>
            <span className="hidden truncate text-muted md:block">{d.cat?.name ?? "Sem categoria"}</span>
            <span className="hidden truncate text-muted md:block">{d.method}</span>
            <span className={`tnum text-right font-bold whitespace-nowrap ${d.income ? "text-pos" : ""}`}>{d.value}</span>
            <RemoveButton t={t} />
          </div>
        );
      })}
    </div>
  );
}

/** Linhas da fatura: quadrado da categoria, data, descrição, parcela, valor. */
export function InvoiceRows({ rows, categories, emptyText }: { rows: Transaction[]; categories: Category[]; emptyText: string }) {
  if (!rows.length) return <Empty>{emptyText}</Empty>;
  const m = maps(categories);
  return (
    <div>
      {rows.map((t) => {
        const d = describe(t, m);
        return (
          <div key={t.id} className="flex items-center gap-3 border-t border-line py-[7px]">
            <Sq color={d.cat ? d.color : "var(--bar)"} />
            <span className="tnum w-[46px] flex-none text-[13px] text-muted">{formatDate(t.date).slice(0, 5)}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{t.description}</span>
            {d.installment && <InstallmentPill label={d.installment} />}
            <span className="tnum w-[84px] flex-none text-right font-bold">{d.value}</span>
            <RemoveButton t={t} />
          </div>
        );
      })}
    </div>
  );
}

/** Linha compacta (Painel, busca): ícone, descrição, "data · forma", valor. */
export function CompactRows({
  rows,
  categories,
  cards,
  size = 40,
  emptyText,
}: {
  rows: Transaction[];
  categories: Category[];
  cards?: CreditCard[];
  size?: number;
  emptyText: string;
}) {
  if (!rows.length) return <Empty>{emptyText}</Empty>;
  const m = maps(categories, cards);
  return (
    <div className="flex flex-col gap-3">
      {rows.map((t) => {
        const d = describe(t, m);
        return (
          <div key={t.id} className="flex items-center gap-3">
            <IconBox icon={d.icon} color={d.color} size={size} radius={12} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{t.description}</span>
              <span className="truncate text-xs text-muted">
                {formatDate(t.date).slice(0, 5)} · {d.method}
              </span>
            </div>
            <span className={`tnum font-bold whitespace-nowrap ${d.income ? "text-pos" : ""}`}>{d.value}</span>
          </div>
        );
      })}
    </div>
  );
}
