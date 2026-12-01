import type { Metadata } from "next";
import {
  createInvestment,
  deleteInvestment,
  deleteMovement,
  setEmergency,
  updateInvestmentValue,
} from "@/app/actions/investments";
import { ActionForm } from "@/components/action-form";
import { SimpleBars, Strip } from "@/components/bars";
import { ActionButton } from "@/components/confirm-button";
import { DialogButton } from "@/components/dialog";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { MovementForm } from "@/components/movement-form";
import { INVESTMENT_ICONS, INVESTMENT_SHORT } from "@/components/palette";
import { Empty, Field, IconBox, Sq, StatTile, Tile, TileGrid, TileHead, inputCls } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { investmentSummaries, monthSeries, netContributions } from "@/lib/finance";
import { INVESTMENT_COLORS, INVESTMENT_TYPES, amount, formatDate, moneyRound, percent } from "@/lib/format";
import { addMonths, currentMonth, monthLabel, monthRange, todayISO } from "@/lib/months";
import type { Investment, InvestmentType } from "@/lib/types";

export const metadata: Metadata = { title: "Investimentos" };

const fmtMonths = (m: number) => m.toFixed(1).replace(".", ",");
const signed = (v: number) => `${v >= 0 ? "+" : "−"}${amount(Math.abs(v))}`;

function InvestmentMenu({ i }: { i: Investment }) {
  return (
    <DialogButton
      title={i.name}
      label={`Saldo, reserva e exclusão de ${i.name}`}
      className="icon-btn"
      trigger={<Icon name="dots-three" size={20} weight="bold" />}
      maxWidth={460}
    >
      <ActionForm action={updateInvestmentValue.bind(null, i.id)} submitLabel="Atualizar saldo" submitClassName="btn btn-soft w-full">
        <Field label="Saldo atual">
          <input
            name="current_value"
            required
            inputMode="decimal"
            defaultValue={i.current_value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            className={`${inputCls} tnum`}
          />
        </Field>
        <p className="text-xs text-muted">Use quando o saldo mudar por rendimento. Aportes e resgates têm botões próprios.</p>
      </ActionForm>
      <div className={`grid gap-2.5 border-t border-line pt-4 ${i.type !== "reserva" ? "grid-cols-2" : ""}`}>
        {i.type !== "reserva" && (
          <ActionButton action={setEmergency.bind(null, i.id, !i.is_emergency)} className="btn btn-soft w-full" formClassName="flex">
            <Icon name={i.is_emergency ? "shield-slash" : "shield-check"} size={16} />
            {i.is_emergency ? "Tirar da reserva" : "Marcar como reserva"}
          </ActionButton>
        )}
        <ActionButton
          action={deleteInvestment.bind(null, i.id)}
          confirm={`Excluir "${i.name}" e todas as movimentações?`}
          className="btn btn-danger w-full"
          formClassName="flex"
        >
          <Icon name="trash" size={16} weight="regular" />
          Excluir
        </ActionButton>
      </div>
    </DialogButton>
  );
}

export default async function InvestmentsPage() {
  const ym = currentMonth();
  const data = await loadFinance(ym, 11);
  const inv = investmentSummaries(data);
  const byId = new Map(inv.items.map((i) => [i.id, i]));
  const invName = new Map(data.investments.map((i) => [i.id, i.name]));

  const recent = monthSeries(data, ym, 3).filter((m) => m.expenses > 0);
  const avgExpenses = recent.length ? recent.reduce((a, m) => a + m.expenses, 0) / recent.length : 0;
  const reserveMonths = avgExpenses > 0 ? inv.emergency / avgExpenses : 0;
  const lastUpdate = data.investments.map((i) => i.value_updated_at).sort().at(-1);
  const n = data.investments.length;

  const allocation = Object.entries(
    data.investments.reduce<Record<string, number>>((acc, i) => {
      acc[i.type] = (acc[i.type] ?? 0) + i.current_value;
      return acc;
    }, {}),
  )
    .filter(([, v]) => v > 0)
    .map(([type, value]) => ({
      name: INVESTMENT_SHORT[type as InvestmentType],
      value,
      color: INVESTMENT_COLORS[type as InvestmentType],
    }))
    .sort((a, b) => b.value - a.value);

  const contributions = monthRange(addMonths(ym, -11), ym).map((m) => ({
    label: monthLabel(m, "short").slice(0, 3),
    value: Math.max(0, netContributions(data, m)),
  }));

  return (
    <>
      <PageHeader
        title="Investimentos"
        subtitle={`${n} ${n === 1 ? "aplicação" : "aplicações"}${lastUpdate ? ` · atualizado em ${formatDate(lastUpdate)}` : ""}`}
      />

      <TileGrid>
        <Tile tone="hero" span={2} rowSpan={2} className="flex flex-col justify-between gap-5 p-[26px]">
          <span className="text-sm font-semibold text-hero-muted">Patrimônio investido</span>
          <span className="num text-[clamp(48px,5.4vw,72px)] tracking-[-0.04em]">{moneyRound(inv.current)}</span>
          {allocation.length ? (
            <div className="flex flex-col gap-2.5">
              <Strip items={allocation} />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-hero-muted">
                {allocation.map((a) => (
                  <span key={a.name} className="flex items-center gap-1.5">
                    <Sq color={a.color} />
                    {a.name} {percent(a.value / inv.current)}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <span className="text-[13px] text-hero-muted">Cadastre seu primeiro investimento em Minhas aplicações.</span>
          )}
        </Tile>

        <StatTile label="Total aportado" value={amount(inv.invested)} hint="Aportes menos resgates" />
        <StatTile
          tone={inv.gain >= 0 ? "lime" : "coral"}
          label="Rendimento"
          value={signed(inv.gain)}
          hint={inv.invested > 0 ? `${percent(inv.gainPct)} sobre o aportado` : "Sem aportes ainda"}
        />

        <Tile tone="sky" span={2} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Icon name="shield-check" size={20} />
              Reserva de emergência
            </span>
            <span className="num text-[22px]">{amount(inv.emergency)}</span>
          </div>
          <div className="flex gap-1" aria-hidden="true">
            {Array.from({ length: 6 }, (_, k) => (
              <span
                key={k}
                className="h-2.5 flex-1 rounded-full"
                style={{ background: k < Math.floor(reserveMonths) ? "var(--tile-ink)" : "rgba(23,23,26,.2)" }}
              />
            ))}
          </div>
          <span className="text-[13px] font-medium">
            {avgExpenses > 0
              ? `Cobre ${fmtMonths(reserveMonths)} dos 6 meses recomendados`
              : inv.emergency > 0
                ? "Registre seus gastos para saber quantos meses ela cobre"
                : "Marque aplicações como reserva para acompanhar aqui"}
          </span>
        </Tile>

        <Tile span={2} className="flex flex-col gap-1 self-start p-6">
          <TileHead
            className="mb-2.5"
            title="Minhas aplicações"
            aside={
              <DialogButton
                title="Novo investimento"
                maxWidth={460}
                className="btn btn-soft h-9 px-3.5 text-[13px]"
                trigger={
                  <>
                    <Icon name="plus" size={14} weight="bold" />
                    Nova
                  </>
                }
              >
                <ActionForm action={createInvestment} submitLabel="Cadastrar" submitClassName="btn btn-primary mt-1 h-12 w-full">
                  <Field label="Nome">
                    <input name="name" required maxLength={80} className={inputCls} placeholder="Ex.: CDB 110% CDI" />
                  </Field>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Field label="Tipo">
                      <select name="type" className={inputCls} defaultValue="renda_fixa">
                        {Object.entries(INVESTMENT_TYPES).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Instituição">
                      <input name="institution" maxLength={60} className={inputCls} placeholder="Ex.: Nubank" />
                    </Field>
                    <Field label="Valor aportado">
                      <input name="initial" inputMode="decimal" className={`${inputCls} tnum`} placeholder="0,00" />
                    </Field>
                    <Field label="Saldo atual">
                      <input name="current_value" inputMode="decimal" className={`${inputCls} tnum`} placeholder="Igual ao aporte" />
                    </Field>
                  </div>
                  <Field label="Data do aporte">
                    <input name="date" type="date" defaultValue={todayISO()} className={inputCls} />
                  </Field>
                  <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input type="checkbox" name="is_emergency" className="size-[18px] accent-[var(--ink)]" />
                    Faz parte da reserva de emergência
                  </label>
                </ActionForm>
              </DialogButton>
            }
          />
          {n ? (
            data.investments.map((i) => {
              const summary = byId.get(i.id)!;
              const reserve = i.is_emergency || i.type === "reserva";
              return (
                <div key={i.id} className="flex items-center gap-3 border-t border-line py-3">
                  <IconBox icon={INVESTMENT_ICONS[i.type]} color={INVESTMENT_COLORS[i.type]} size={44} iconSize={20} radius={14} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="flex min-w-0 items-center gap-2 text-[15px] font-semibold">
                      <span className="truncate">{i.name}</span>
                      {reserve && i.type !== "reserva" && <Icon name="shield-check" size={15} className="flex-none text-muted" />}
                    </span>
                    <span className="truncate text-xs text-muted">
                      {INVESTMENT_TYPES[i.type]}
                      {i.institution && ` · ${i.institution}`}
                    </span>
                  </div>
                  <div className="flex flex-none flex-col items-end">
                    <span className="tnum text-[15px] font-bold">{amount(i.current_value)}</span>
                    <span className={`tnum text-xs font-semibold ${summary.gain >= 0 ? "text-pos" : "text-neg"}`}>
                      {signed(summary.gain)}
                    </span>
                  </div>
                  <div className="flex flex-none items-center gap-1">
                    <DialogButton
                      title={`Aportar em ${i.name}`}
                      label="Aportar"
                      maxWidth={420}
                      className="flex h-8 min-w-8 items-center justify-center gap-1 rounded-[10px] bg-lime px-2 text-[13px] font-bold text-tile-ink hover:opacity-85 md:px-2.5"
                      trigger={
                        <>
                          <Icon name="plus" size={15} weight="bold" />
                          <span className="hidden md:inline">Aportar</span>
                        </>
                      }
                    >
                      <MovementForm investmentId={i.id} kind="deposit" balance={i.current_value} />
                    </DialogButton>
                    <DialogButton
                      title={`Resgatar de ${i.name}`}
                      label="Resgatar"
                      maxWidth={420}
                      className="flex h-8 min-w-8 items-center justify-center gap-1 rounded-[10px] bg-coral px-2 text-[13px] font-bold text-tile-ink hover:opacity-85 md:px-2.5"
                      trigger={
                        <>
                          <Icon name="minus" size={15} weight="bold" />
                          <span className="hidden md:inline">Resgatar</span>
                        </>
                      }
                    >
                      <MovementForm investmentId={i.id} kind="withdrawal" balance={i.current_value} />
                    </DialogButton>
                    <InvestmentMenu i={i} />
                  </div>
                </div>
              );
            })
          ) : (
            <Empty>Nenhum investimento cadastrado. Use “Nova” para começar.</Empty>
          )}
        </Tile>

        <div className="flex min-w-0 flex-col gap-3.5 sm:col-span-2">
          <Tile className="flex flex-col gap-3.5 p-6">
            <TileHead title="Aportes líquidos" aside={<span className="text-[13px] text-muted">12 meses</span>} />
            <SimpleBars height={120} color="var(--mint)" data={contributions} />
          </Tile>
          <Tile className="flex flex-col gap-1 p-6">
            <h2 className="tile-title mb-2.5">Movimentações recentes</h2>
            {data.movements.length ? (
              data.movements.slice(0, 8).map((m) => (
                <div key={m.id} className="flex items-center gap-3 border-t border-line py-[7px]">
                  <span className="tnum w-[46px] flex-none text-[13px] text-muted">{formatDate(m.date).slice(0, 5)}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{invName.get(m.investment_id)}</span>
                  <span className={`pill text-tile-ink ${m.kind === "deposit" ? "bg-lime" : "bg-coral"}`}>
                    {m.kind === "deposit" ? "Aporte" : "Resgate"}
                  </span>
                  <span className="tnum w-[84px] flex-none text-right font-bold">{amount(m.amount)}</span>
                  <ActionButton action={deleteMovement.bind(null, m.id)} confirm="Excluir esta movimentação?" title="Excluir">
                    <Icon name="trash" size={17} weight="regular" />
                  </ActionButton>
                </div>
              ))
            ) : (
              <Empty>Nenhuma movimentação ainda.</Empty>
            )}
          </Tile>
        </div>
      </TileGrid>
    </>
  );
}
