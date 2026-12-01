import type { Metadata } from "next";
import Link from "next/link";
import { PairBars, STACK_COLORS, StackedBars } from "@/components/bars";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { catColor } from "@/components/palette";
import { CompactRows } from "@/components/transaction-list";
import { Empty, Legend, StatTile, Tile, TileGrid, TileHead } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { monthSeries } from "@/lib/finance";
import { PAYMENT_METHODS, amount, money, percent } from "@/lib/format";
import { addMonths, monthLabel, monthStart, parseMonth } from "@/lib/months";
import type { PaymentMethod } from "@/lib/types";

export const metadata: Metadata = { title: "Histórico" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** "2026-04" -> "Abr/26" */
const shortCap = (ym: string) => {
  const l = monthLabel(ym, "short");
  return l.charAt(0).toUpperCase() + l.slice(1);
};
const mon = (ym: string) => monthLabel(ym, "short").slice(0, 3);


export default async function HistoryPage({ searchParams }: PageProps<"/historico">) {
  const params = await searchParams;
  const ym = parseMonth(params.mes);
  const q = first(params.q).trim();
  const cat = first(params.categoria);
  const method = first(params.forma);

  const data = await loadFinance(ym, 11);
  const series = monthSeries(data, ym, 12);
  const active = series.filter((m) => m.expenses > 0 || m.extraIncome > 0);
  const avgExpenses = active.length ? active.reduce((a, m) => a + m.expenses, 0) / active.length : 0;
  const totalSaved = series.reduce((a, m) => a + Math.max(0, m.balance), 0);
  const best = [...active].sort((a, b) => a.expenses - b.expenses)[0];
  const worst = [...active].sort((a, b) => b.expenses - a.expenses)[0];

  // Evolução das categorias nos últimos 6 meses
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  const last6 = series.slice(-6);
  const catIds = [...new Set(last6.flatMap((m) => m.byCategory.map((c) => c.id)))];
  const catRows = catIds
    .map((id) => {
      const info = last6.flatMap((m) => m.byCategory).find((c) => c.id === id)!;
      const values = last6.map((m) => m.byCategory.find((c) => c.id === id)?.total ?? 0);
      return { ...info, bg: catColor(catById.get(id)?.color ?? info.color, info.name), values, sum: values.reduce((a, b) => a + b, 0) };
    })
    .sort((a, b) => b.sum - a.sum);
  const maxCell = Math.max(1, ...catRows.flatMap((r) => r.values));

  // Busca de lançamentos
  const needle = q.toLowerCase();
  const end = monthStart(ym);
  const filtered = data.transactions
    .filter((t) => t.reference_month <= end)
    .filter((t) => !needle || t.description.toLowerCase().includes(needle) || t.notes?.toLowerCase().includes(needle))
    .filter((t) => !cat || t.category_id === cat)
    .filter((t) => !method || t.payment_method === method)
    .slice(0, 200);
  const searchLimit = q || cat || method ? 40 : 8;
  const filteredTotal = filtered.filter((t) => t.kind === "expense").reduce((a, t) => a + t.amount, 0);

  const filterHref = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ mes: ym, q, categoria: cat, forma: method, ...patch });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/historico?${p.toString()}`;
  };
  const usedCategories = new Set(data.transactions.map((t) => t.category_id));
  const filterCats = data.categories.filter((c) => usedCategories.has(c.id) || c.id === cat);
  const usedMethods = new Set(data.transactions.map((t) => t.payment_method));
  const filterMethods = (Object.keys(PAYMENT_METHODS) as PaymentMethod[]).filter((m) => usedMethods.has(m) || m === method);

  return (
    <>
      <PageHeader
        title="Histórico"
        subtitle={`Últimos 12 meses até ${monthLabel(ym).toLowerCase()}`}
        month={{ ym, basePath: "/historico" }}
      />

      <TileGrid>
        <StatTile label="Média de gastos/mês" value={amount(avgExpenses)} hint={`${active.length} ${active.length === 1 ? "mês" : "meses"}`} />
        <StatTile tone="lime" label="Total poupado" value={amount(totalSaved)} hint="Soma dos saldos positivos" />
        <StatTile tone="mint" label="Mês mais econômico" value={best ? shortCap(best.ym) : "—"} hint={best ? amount(best.expenses) : "Sem dados"} />
        <StatTile tone="coral" label="Mês mais caro" value={worst ? shortCap(worst.ym) : "—"} hint={worst ? amount(worst.expenses) : "Sem dados"} />

        <Tile span={4} className="flex flex-col gap-3.5 p-6">
          <TileHead
            title="Receitas e despesas, 12 meses"
            aside={
              <Legend
                items={[
                  { label: "Receitas", color: "var(--lime)" },
                  { label: "Despesas", color: "var(--ink)" },
                ]}
              />
            }
          />
          <PairBars
            height={200}
            data={series.map((m) => ({ label: mon(m.ym), income: m.income, expense: m.expenses, balance: m.balance }))}
          />
        </Tile>

        <Tile span={2} className="flex flex-col self-start p-6">
          <h2 className="tile-title mb-3.5">Mês a mês</h2>
          <div className="grid grid-cols-[1fr_1fr_1fr_1fr_64px] gap-2 py-2 text-xs font-semibold text-muted">
            <span>Mês</span>
            <span className="text-right">Receitas</span>
            <span className="text-right">Despesas</span>
            <span className="text-right">Saldo</span>
            <span className="text-right">Poup.</span>
          </div>
          {[...series].reverse().map((m) => (
            <Link
              key={m.ym}
              href={`/dashboard?mes=${m.ym}`}
              title={`Fixas ${money(m.fixedTotal)} · Cartão ${money(m.cardTotal)} · Outras ${money(m.otherTotal)}`}
              className="tnum grid grid-cols-[1fr_1fr_1fr_1fr_64px] gap-2 border-t border-line py-2 text-[13px] transition-colors hover:bg-soft"
            >
              <span className="font-semibold">{shortCap(m.ym)}</span>
              <span className="truncate text-right">{amount(m.income)}</span>
              <span className="truncate text-right">{amount(m.expenses)}</span>
              <span className={`truncate text-right font-bold ${m.balance < 0 ? "text-neg" : "text-pos"}`}>{amount(m.balance)}</span>
              <span className="text-right text-muted">{m.income > 0 ? percent(m.savingsRate) : "—"}</span>
            </Link>
          ))}
        </Tile>

        <Tile span={2} className="flex flex-col gap-3 self-start p-6">
          <h2 className="tile-title">Buscar lançamentos</h2>
          <form className="flex h-[50px] items-center gap-2.5 rounded-2xl bg-soft px-4 focus-within:outline-2 focus-within:outline-ink">
            <input type="hidden" name="mes" value={ym} />
            {cat && <input type="hidden" name="categoria" value={cat} />}
            {method && <input type="hidden" name="forma" value={method} />}
            <Icon name="magnifying-glass" size={18} weight="regular" className="flex-none text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Descrição ou observação"
              aria-label="Buscar por descrição ou observação"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none focus-visible:outline-none"
            />
          </form>

          {filterCats.length > 0 && (
            <div className="scrollbar-none -mx-6 flex gap-2 overflow-x-auto px-6">
              <Link href={filterHref({ categoria: "" })} className="chip py-1.5" aria-current={!cat ? "true" : undefined}>
                Todas
              </Link>
              {filterCats.map((c) => (
                <Link
                  key={c.id}
                  href={filterHref({ categoria: cat === c.id ? "" : c.id })}
                  className="chip py-1.5 text-tile-ink"
                  style={{ background: catColor(c.color, c.name), borderColor: cat === c.id ? "var(--ink)" : "transparent" }}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
          {filterMethods.length > 0 && (
            <div className="scrollbar-none -mx-6 flex gap-2 overflow-x-auto px-6">
              <Link href={filterHref({ forma: "" })} className="chip py-1.5" aria-current={!method ? "true" : undefined}>
                Todas as formas
              </Link>
              {filterMethods.map((m) => (
                <Link
                  key={m}
                  href={filterHref({ forma: method === m ? "" : m })}
                  className="chip py-1.5"
                  aria-current={method === m ? "true" : undefined}
                >
                  {PAYMENT_METHODS[m]}
                </Link>
              ))}
            </div>
          )}

          <span className="text-[13px] text-muted">
            {filtered.length} {filtered.length === 1 ? "lançamento encontrado" : "lançamentos encontrados"} · gastos{" "}
            <strong className="tnum text-ink">{money(filteredTotal)}</strong>
          </span>
          <CompactRows
            rows={filtered.slice(0, searchLimit)}
            categories={data.categories}
            cards={data.cards}
            size={36}
            emptyText="Nenhum lançamento encontrado."
          />
          {filtered.length > searchLimit && (
            <span className="text-[13px] text-muted">Mostrando os {searchLimit} mais recentes. Busque ou filtre para ver outros.</span>
          )}
        </Tile>

        {catRows.length > 0 && (
          <Tile span={4} className="flex flex-col gap-3.5 p-6">
            <TileHead title="Evolução por categoria" aside={<span className="text-[13px] text-muted">6 meses</span>} />
            <div className="-mx-6 overflow-x-auto px-6">
              <table className="tnum w-full min-w-[720px] border-collapse text-[13px]">
                <thead>
                  <tr className="text-xs font-semibold text-muted">
                    <th className="py-2 text-left font-semibold">Categoria</th>
                    {last6.map((m) => (
                      <th key={m.ym} className="px-1 py-2 text-right font-semibold">
                        {shortCap(m.ym)}
                      </th>
                    ))}
                    <th className="py-2 pl-2 text-right font-semibold">Média</th>
                  </tr>
                </thead>
                <tbody>
                  {catRows.map((r) => (
                    <tr key={r.id} className="border-t border-line">
                      <td className="py-1.5 pr-2">
                        <span className="flex items-center gap-2 font-semibold">
                          <span className="size-2.5 flex-none rounded-[3px]" style={{ background: r.bg }} />
                          {r.name}
                        </span>
                      </td>
                      {r.values.map((v, i) => (
                        <td key={i} className="p-[3px]">
                          <span
                            className="block rounded-lg px-2 py-1.5 text-right"
                            style={{
                              background: v > 0 ? `color-mix(in srgb, ${r.bg} ${Math.round(30 + (v / maxCell) * 70)}%, transparent)` : "transparent",
                              color: v > 0 ? "var(--tile-ink)" : "var(--muted)",
                            }}
                          >
                            {v > 0 ? amount(v) : "—"}
                          </span>
                        </td>
                      ))}
                      <td className="py-1.5 pl-2 text-right font-bold">{amount(r.sum / 6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Tile>
        )}

        <Tile span={4} className="flex flex-col gap-3.5 p-6">
          <TileHead
            title="Composição das despesas"
            aside={
              <Legend
                items={[
                  { label: "Fixas", color: STACK_COLORS.fixed },
                  { label: "Cartão", color: STACK_COLORS.card },
                  { label: "Outras", color: STACK_COLORS.other },
                ]}
              />
            }
          />
          {active.length ? (
            <StackedBars
              height={200}
              data={series.map((m) => ({ label: mon(m.ym), fixed: m.fixedTotal, card: m.cardTotal, other: m.otherTotal }))}
            />
          ) : (
            <Empty>Sem despesas nos últimos 12 meses.</Empty>
          )}
          <span className="text-[13px] text-muted">
            {shortCap(addMonths(ym, -11))} a {shortCap(ym)}
          </span>
        </Tile>
      </TileGrid>
    </>
  );
}
