import type { Metadata } from "next";
import Link from "next/link";
import { InsightList } from "@/components/insight-list";
import { PageHeader } from "@/components/page-header";
import { catColor } from "@/components/palette";
import { Empty, Progress, Sq, Tile, TileGrid, TileHead } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { monthSummary } from "@/lib/finance";
import { amount, percent, plainInt } from "@/lib/format";
import { generateInsights, healthScore } from "@/lib/insights";
import { monthName, parseMonth } from "@/lib/months";

export const metadata: Metadata = { title: "Insights" };

/** Valor futuro de aportes mensais constantes. */
const futureValue = (monthly: number, rate: number, months: number) => monthly * ((Math.pow(1 + rate, months) - 1) / rate);

const MONTHLY_RATE = 0.008; // ~10% ao ano, conservador para renda fixa

const TRACK = "rgba(23,23,26,.15)";

export default async function InsightsPage({ searchParams }: PageProps<"/insights">) {
  const ym = parseMonth((await searchParams).mes);
  const data = await loadFinance(ym);
  const s = monthSummary(data, ym);
  const insights = generateInsights(data, ym);
  const health = healthScore(data, ym);
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  const color = (id: string, fallback: string, name: string) => catColor(catById.get(id)?.color ?? fallback, name);

  const saved = Math.max(0, s.balance);
  const rule = [
    { label: "Necessidades", value: s.essential, target: 0.5, bg: "bg-coral" },
    { label: "Estilo de vida", value: s.lifestyle, target: 0.3, bg: "bg-sun" },
    { label: "Poupança", value: saved, target: 0.2, bg: "bg-lime" },
  ];

  const budgets = s.byCategory.filter((c) => c.budget);
  const cuttable = s.byCategory.filter((c) => c.nature === "lifestyle" && c.total > 0).slice(0, 3);

  return (
    <>
      <PageHeader
        title="Insights"
        subtitle={`Análise de ${monthName(ym)} e sugestões para melhorar sua vida financeira`}
        month={{ ym, basePath: "/insights" }}
      />

      <TileGrid>
        <Tile tone="lilac" className="flex flex-col gap-[18px] p-6">
          <span className="text-sm font-semibold">Saúde financeira</span>
          <div className="flex items-baseline gap-2">
            <span className="num text-[88px] leading-[0.9] tracking-[-0.04em]">{health.score}</span>
            <span className="text-[15px] font-semibold">/100 · {health.label}</span>
          </div>
          <div className="flex flex-col gap-3 text-[13px]">
            {health.parts.map((p) => (
              <div key={p.label} className="flex flex-col gap-[5px]">
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{p.label}</span>
                  <span className="tnum">
                    {Math.round(p.value * p.weight)}/{p.weight}
                  </span>
                </div>
                <Progress value={p.value} height={6} track={TRACK} color={p.value < 0.4 ? "var(--neg)" : "var(--tile-ink)"} />
              </div>
            ))}
          </div>
        </Tile>

        <Tile span={3} className="flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-1.5">
            <h2 className="tile-title">Regra 50/30/20</h2>
            <p className="text-sm text-muted">50% da renda para necessidades, 30% para desejos e 20% para o futuro.</p>
          </div>
          {s.income > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {rule.map((r) => {
                const share = r.value / s.income;
                const ok = r.target === 0.2 ? share >= r.target : share <= r.target;
                return (
                  <div key={r.label} className={`flex flex-col gap-2.5 rounded-[20px] p-[18px] text-tile-ink ${r.bg}`}>
                    <span className="text-[13px] font-semibold">{r.label}</span>
                    <span className="num text-4xl">{percent(share)}</span>
                    <div className="relative">
                      <Progress value={share} track={TRACK} color="var(--tile-ink)" />
                      <span
                        className="absolute -top-1 h-4 w-0.5"
                        style={{ left: `${r.target * 100}%`, background: ok ? "var(--tile-ink)" : "var(--neg)" }}
                      />
                    </div>
                    <span className="text-xs font-medium">
                      meta {percent(r.target)} · {amount(r.value)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty>
              Informe sua renda mensal em{" "}
              <Link href="/configuracoes" className="link text-ink">
                Configurações
              </Link>{" "}
              para ver esta análise.
            </Empty>
          )}
          {s.income > 0 && (
            <p className="text-xs text-muted">Gastos sem categoria não entram nesta conta.</p>
          )}
        </Tile>

        <Tile span={2} className="flex flex-col gap-2.5 self-start p-6">
          <h2 className="tile-title mb-1.5">Análises e alertas</h2>
          <InsightList insights={insights} />
        </Tile>

        <div className="flex min-w-0 flex-col gap-3.5 sm:col-span-2">
          <Tile className="flex flex-col gap-3.5 p-6">
            <TileHead
              title="Orçamentos por categoria"
              aside={
                <Link href="/configuracoes" className="link text-[13px]">
                  Definir limites
                </Link>
              }
            />
            {budgets.length ? (
              budgets.map((c) => {
                const ratio = c.total / c.budget!;
                return (
                  <div key={c.id} className="flex flex-col gap-1.5">
                    <div className="flex justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2 font-semibold">
                        <Sq color={color(c.id, c.color, c.name)} />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className={`tnum text-[13px] whitespace-nowrap ${ratio > 1 ? "font-semibold text-neg" : "text-muted"}`}>
                        {amount(c.total)} / {amount(c.budget!)}
                      </span>
                    </div>
                    <Progress value={ratio} />
                  </div>
                );
              })
            ) : (
              <Empty>Defina limites mensais por categoria para acompanhar aqui.</Empty>
            )}
          </Tile>

          <Tile tone="mint" className="flex flex-col gap-3.5 p-6">
            <h2 className="tile-title">Quanto você ganharia cortando 20%</h2>
            {cuttable.length ? (
              <>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {cuttable.map((c) => {
                    const monthly = c.total * 0.2;
                    return (
                      <div key={c.id} className="flex min-w-0 flex-col gap-1 rounded-sub bg-white/55 p-3.5">
                        <span className="truncate text-[13px] font-semibold">{c.name}</span>
                        <span className="tnum text-xs">{amount(monthly)}/mês</span>
                        <span className="num mt-1.5 text-xl">{plainInt(futureValue(monthly, MONTHLY_RATE, 60))}</span>
                        <span className="text-[11px]">em 5 anos</span>
                      </div>
                    );
                  })}
                </div>
                <span className="text-xs">Simulação com rendimento de 0,8% ao mês.</span>
              </>
            ) : (
              <p className="text-sm">Sem gastos de estilo de vida neste mês.</p>
            )}
          </Tile>
        </div>
      </TileGrid>
    </>
  );
}
