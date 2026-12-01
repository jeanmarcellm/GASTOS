import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { IncomeForm } from "@/components/income-form";
import { PageHeader } from "@/components/page-header";
import { TransactionRows } from "@/components/transaction-list";
import { StatTile, Tile, TileGrid, TileHead } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { monthSummary } from "@/lib/finance";
import { amount } from "@/lib/format";
import { parseMonth } from "@/lib/months";

export const metadata: Metadata = { title: "Lançamentos" };

export default async function TransactionsPage({ searchParams }: PageProps<"/lancamentos">) {
  const params = await searchParams;
  const ym = parseMonth(params.mes);
  const list = params.lista === "receitas" ? "receitas" : "gastos";
  const data = await loadFinance(ym, 0);
  const s = monthSummary(data, ym);
  const others = s.expenseTx.filter((t) => t.payment_method !== "credit_card");
  const avgTicket = others.length ? s.otherTotal / others.length : 0;
  const listHref = (l: string) => `/lancamentos?mes=${ym}${l === "receitas" ? "&lista=receitas" : ""}`;

  return (
    <>
      <PageHeader
        title="Lançamentos"
        subtitle="Compras do dia a dia (Pix, débito, dinheiro, boleto) e receitas extras"
        month={{ ym, basePath: "/lancamentos", query: list === "receitas" ? { lista: "receitas" } : {} }}
      />

      <TileGrid>
        <StatTile
          tone="coral"
          icon="receipt"
          label="Outros gastos"
          value={amount(s.otherTotal)}
          hint={`${others.length} ${others.length === 1 ? "compra" : "compras"}`}
        />
        <StatTile tone="card" icon="tag" label="Ticket médio" value={amount(avgTicket)} hint="por compra" />
        <StatTile
          tone="lime"
          icon="arrow-down-left"
          label="Receitas extras"
          value={amount(s.extraIncome)}
          hint={`${s.incomeTx.length} ${s.incomeTx.length === 1 ? "entrada" : "entradas"}`}
        />
        <StatTile
          tone="navy"
          icon="credit-card"
          label="Compras no cartão"
          value={amount(s.cardTotal)}
          hint="Veja em Cartões →"
          href={`/cartoes?mes=${ym}`}
        />

        <Tile span={3} className="flex flex-col gap-2 p-6">
          <TileHead
            className="mb-2"
            title="Do mês"
            aside={
              <nav className="seg" aria-label="Filtrar lista">
                <Link href={listHref("gastos")} className="seg-opt" aria-current={list === "gastos" ? "page" : undefined}>
                  Gastos
                </Link>
                <Link href={listHref("receitas")} className="seg-opt" aria-current={list === "receitas" ? "page" : undefined}>
                  Receitas extras
                </Link>
              </nav>
            }
          />
          {list === "gastos" ? (
            <TransactionRows rows={others} categories={data.categories} emptyText="Nenhum gasto avulso neste mês." />
          ) : (
            <TransactionRows rows={s.incomeTx} categories={data.categories} emptyText="Nenhuma receita extra neste mês." />
          )}
        </Tile>

        <Tile tone="sun" className="flex flex-col gap-3.5 self-start p-6">
          <Icon name="calendar-check" size={26} />
          <h2 className="tile-title">Renda mensal fixa</h2>
          <p className="text-[13px] leading-normal">
            Salário líquido que entra todo mês. Conta como receita em todos os meses, sem lançar de novo.
          </p>
          <IncomeForm value={data.profile.monthly_income} />
        </Tile>
      </TileGrid>
    </>
  );
}
