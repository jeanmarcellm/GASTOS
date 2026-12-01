import type { Metadata } from "next";
import Link from "next/link";
import { MonthBars } from "@/components/bars";
import { Icon } from "@/components/icon";
import { IncomeForm } from "@/components/income-form";
import { INSIGHT_LEVELS } from "@/components/insight-list";
import { PageHeader } from "@/components/page-header";
import { cardColor, catColor, catIcon } from "@/components/palette";
import { CompactRows } from "@/components/transaction-list";
import { Empty, IconBox, Progress, StatTile, Tile, TileGrid, TileHead } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { UNCATEGORIZED, cardStatus, monthSeries, monthSummary } from "@/lib/finance";
import { amount, money, moneyParts, percent } from "@/lib/format";
import { generateInsights, healthScore } from "@/lib/insights";
import { monthLabel, monthName, parseMonth } from "@/lib/months";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const ym = parseMonth((await searchParams).mes);
  const data = await loadFinance(ym);
  const s = monthSummary(data, ym);
  const series = monthSeries(data, ym, 6);
  const insights = generateInsights(data, ym);
  const health = healthScore(data, ym);
  const firstName = data.profile.full_name?.split(" ")[0];
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  const q = `?mes=${ym}`;

  // Saldo
  const bal = moneyParts(s.balance);

  // Para onde foi: 4 maiores categorias + "+N categorias"
  const prev3 = series.slice(-4, -1).filter((m) => m.expenses > 0);
  const aboveAvg = (id: string, total: number) => {
    if (id === UNCATEGORIZED.id || !prev3.length) return false;
    const avg = prev3.reduce((a, m) => a + (m.byCategory.find((c) => c.id === id)?.total ?? 0), 0) / prev3.length;
    return avg > 0 && total > avg * 1.3;
  };
  const cats = s.byCategory.map((c) => {
    const cat = catById.get(c.id);
    return {
      ...c,
      bg: c.id === UNCATEGORIZED.id ? "var(--sand)" : catColor(cat?.color ?? c.color, c.name),
      icon: catIcon(cat?.name),
      up: aboveAvg(c.id, c.total),
    };
  });
  const [top, ...others] = cats;
  const shown = others.slice(0, 3);
  const hidden = others.slice(3);
  const hiddenTotal = hidden.reduce((a, c) => a + c.total, 0);

  // Cartão de maior uso
  const cards = data.cards
    .map((c) => cardStatus(data, c, ym))
    .sort((a, b) => b.usage - a.usage || b.invoiceTotal - a.invoiceTotal);
  const card = cards[0];

  const unpaid = s.fixedItems.filter((f) => !f.paid).sort((a, b) => a.expense.due_day - b.expense.due_day);
  const unpaidTotal = unpaid.reduce((a, f) => a + f.amount, 0);
  const recent = [...s.expenseTx, ...s.incomeTx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const highlight = insights[0];

  return (
    <>
      <PageHeader
        title={firstName ? `Oi, ${firstName} 👋` : "Painel"}
        subtitle={`Resumo de ${monthName(ym)} de ${ym.slice(0, 4)}`}
        month={{ ym, basePath: "/dashboard" }}
      />

      <TileGrid className="lg:auto-rows-[minmax(150px,auto)]">
        {data.profile.monthly_income <= 0 && (
          <Tile tone="sun" span={4} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="flex max-w-[52ch] flex-col gap-1.5">
              <h2 className="tile-title">Qual é a sua renda mensal fixa?</h2>
              <p className="text-sm leading-normal">
                Informe o salário líquido que cai todo mês. Com ele calculamos saldo, taxa de poupança e os insights.
              </p>
            </div>
            <IncomeForm value={0} inline />
          </Tile>
        )}

        {/* 1. Saldo */}
        <Tile tone="hero" span={2} className="flex flex-col justify-between gap-4 p-[26px]">
          <span className="text-sm font-semibold text-hero-muted">Saldo de {monthName(ym)}</span>
          <span className="num text-[clamp(44px,5vw,64px)] tracking-[-0.04em]">
            {bal.sign}
            {bal.whole}
            <span className="text-hero-muted">{bal.cents}</span>
          </span>
          {s.balance < 0 ? (
            <span className="pill self-start bg-coral px-3 py-[7px] text-[13px] text-tile-ink">
              <Icon name="trend-down" size={15} weight="bold" />
              Você gastou {money(-s.balance)} a mais do que ganhou
            </span>
          ) : s.income > 0 ? (
            <span className="pill self-start bg-lime px-3 py-[7px] text-[13px] text-tile-ink">
              <Icon name="trend-up" size={15} weight="bold" />
              {percent(s.savingsRate)} da renda guardada
            </span>
          ) : (
            <span className="text-[13px] text-hero-muted">Cadastre sua renda para ver quanto sobra.</span>
          )}
        </Tile>

        {/* 2–3. Receitas e despesas */}
        <StatTile
          tone="lime"
          icon="arrow-down-left"
          label="Receitas"
          value={amount(s.income)}
          hint={s.extraIncome > 0 ? `${amount(s.extraIncome)} extras` : "Renda mensal"}
        />
        <StatTile
          tone="coral"
          icon="arrow-up-right"
          label="Despesas"
          value={amount(s.expenses)}
          hint={`${s.expenseTx.length + s.fixedItems.length} lançamentos`}
        />

        {/* 4. Para onde foi */}
        <Tile span={2} rowSpan={2} className="flex flex-col gap-4 p-6">
          <h2 className="tile-title">Para onde foi</h2>
          {top ? (
            <div className="grid flex-1 auto-rows-[minmax(76px,auto)] grid-cols-2 gap-2.5 text-tile-ink">
              <div className="row-span-2 flex flex-col justify-between gap-4 rounded-sub p-4" style={{ background: top.bg }}>
                <Icon name={top.icon} size={26} />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-semibold">
                    {top.name} · {percent(top.total / s.expenses)}
                    {top.up && " ↑"}
                  </span>
                  <span className="num text-2xl">{amount(top.total)}</span>
                </div>
              </div>
              {shown.map((c) => (
                <div key={c.id} className="flex items-end justify-between gap-2 rounded-sub p-3.5" style={{ background: c.bg }}>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[13px] font-semibold">
                      {c.name}
                      {c.up && " ↑"}
                    </span>
                    <span className="num text-xl">{amount(c.total)}</span>
                  </div>
                  <Icon name={c.icon} size={22} className="flex-none" />
                </div>
              ))}
              {hidden.length > 0 && (
                <Link
                  href={`/historico${q}`}
                  className="flex items-end justify-between gap-2 rounded-sub bg-soft p-3.5 text-ink transition-opacity hover:opacity-80"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[13px] font-semibold">
                      +{hidden.length} {hidden.length === 1 ? "categoria" : "categorias"}
                    </span>
                    <span className="num text-xl">{amount(hiddenTotal)}</span>
                  </div>
                  <Icon name="arrow-right" size={20} weight="regular" />
                </Link>
              )}
            </div>
          ) : (
            <Empty>Nenhum gasto registrado neste mês.</Empty>
          )}
        </Tile>

        {/* 5. 6 meses */}
        <Tile span={2} className="flex flex-col gap-3">
          <TileHead title="6 meses" aside={<span className="text-[13px] text-muted">gasto mensal</span>} />
          <MonthBars
            data={series.map((m) => ({
              label: monthLabel(m.ym, "short").slice(0, 3),
              value: m.expenses,
              negative: m.balance < 0 && m.expenses > 0,
            }))}
          />
        </Tile>

        {/* 6. Saúde financeira */}
        <Tile tone="lilac" href={`/insights${q}`} className="flex flex-col justify-between gap-4">
          <span className="text-sm font-semibold">Saúde financeira</span>
          <div className="flex items-baseline gap-1.5">
            <span className="num text-5xl">{health.score}</span>
            <span className="text-sm font-semibold">/100 · {health.label}</span>
          </div>
        </Tile>

        {/* 7. Cartão */}
        {card ? (
          <Tile
            tone="none"
            href={`/cartoes${q}`}
            className="flex flex-col justify-between gap-4 p-5 text-white"
            style={{ background: cardColor(card.card.color) }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[13px] font-semibold opacity-80">{card.card.name}</span>
              <Icon name="credit-card" size={22} className="flex-none" />
            </div>
            <div className="flex flex-col gap-2">
              <span className="num text-2xl">{amount(card.invoiceTotal)}</span>
              {card.card.credit_limit > 0 && (
                <Progress
                  value={card.usage}
                  height={6}
                  track="rgba(255,255,255,.2)"
                  color={card.usage >= 0.8 ? "var(--coral)" : "var(--lime)"}
                />
              )}
              <span className="text-xs opacity-80">
                {card.card.credit_limit > 0 ? `${percent(card.usage)} do limite · ` : ""}vence dia {card.card.due_day}
              </span>
            </div>
          </Tile>
        ) : (
          <Tile tone="soft" href="/cartoes" className="flex flex-col justify-between gap-4">
            <Icon name="credit-card" size={26} />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Nenhum cartão</span>
              <span className="text-xs text-muted">Cadastre em Cartões →</span>
            </div>
          </Tile>
        )}

        {/* 8. Contas a pagar */}
        <Tile span={2} className="flex flex-col gap-3">
          <TileHead
            title="Contas a pagar"
            aside={unpaid.length > 0 && <span className="tnum text-[13px] text-muted">{money(unpaidTotal)}</span>}
          />
          {unpaid.length ? (
            unpaid.slice(0, 4).map((f) => (
              <div key={f.expense.id} className="flex items-center gap-3">
                <span className="tnum flex size-10 flex-none items-center justify-center rounded-xl bg-soft font-extrabold">
                  {f.expense.due_day}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{f.expense.description}</span>
                <span className="tnum font-bold">{amount(f.amount)}</span>
              </div>
            ))
          ) : (
            <Empty>{s.fixedItems.length ? "Todas as contas fixas do mês estão pagas." : "Nenhuma despesa fixa cadastrada."}</Empty>
          )}
          {unpaid.length > 4 && (
            <Link href={`/despesas-fixas${q}`} className="text-[13px] font-bold text-muted hover:text-ink">
              Mais {unpaid.length - 4} {unpaid.length - 4 === 1 ? "conta" : "contas"} →
            </Link>
          )}
        </Tile>

        {/* 9. Últimos lançamentos */}
        <Tile span={2} className="flex flex-col gap-3">
          <TileHead
            title="Últimos lançamentos"
            aside={
              recent.length > 0 && (
                <Link href={`/lancamentos${q}`} className="text-[13px] font-bold text-muted hover:text-ink">
                  Ver todos
                </Link>
              )
            }
          />
          <CompactRows rows={recent} categories={data.categories} cards={data.cards} emptyText="Nenhum lançamento neste mês." />
        </Tile>

        {/* 10. Insight destaque */}
        {highlight && (
          <Tile span={4} className="flex flex-wrap items-center gap-4 px-[22px] py-[18px] sm:flex-nowrap">
            <IconBox
              icon={highlight.level === "positive" || highlight.level === "info" ? "lightbulb" : INSIGHT_LEVELS[highlight.level].icon}
              color="var(--sun)"
              size={44}
              iconSize={22}
              radius={14}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[15px] font-bold">{highlight.title}</span>
              <span className="text-sm text-muted">{highlight.detail}</span>
            </div>
            <Link href={`/insights${q}`} className="flex flex-none items-center gap-1.5 text-sm font-bold whitespace-nowrap hover:opacity-75">
              Ver insights <Icon name="arrow-right" size={15} weight="regular" />
            </Link>
          </Tile>
        )}
      </TileGrid>
    </>
  );
}
