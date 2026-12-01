import { money, plainInt } from "@/lib/format";

const pctOf = (v: number, max: number) => `${max > 0 ? (Math.max(0, v) / max) * 100 : 0}%`;

function Labels({ labels, gap, current, size = 11 }: { labels: string[]; gap: number; current?: number; size?: number }) {
  return (
    <div className="flex" style={{ gap }}>
      {labels.map((l, i) => (
        <span
          key={i}
          className={`min-w-0 flex-1 truncate text-center font-semibold ${i === current ? "text-ink" : "text-muted"}`}
          style={{ fontSize: size }}
        >
          {l}
        </span>
      ))}
    </div>
  );
}

/** Barras de gasto mensal (Painel): neutras, mês no vermelho em coral, mês atual em `--ink`. */
export function MonthBars({
  data,
  height = 90,
}: {
  data: { label: string; value: number; negative: boolean }[];
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const last = data.length - 1;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-end gap-3" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={i}
            title={`${d.label}: ${money(d.value)}`}
            className="min-h-1.5 flex-1 rounded-[10px]"
            style={{
              height: pctOf(d.value, max),
              background: i === last ? "var(--ink)" : d.negative ? "var(--coral)" : "var(--bar)",
            }}
          />
        ))}
      </div>
      <Labels labels={data.map((d) => d.label)} gap={12} current={last} size={12} />
    </div>
  );
}

export type PairPoint = { label: string; income: number; expense: number; balance: number };

/** Pares de barras receitas (lima) × despesas (`--ink`; mês negativo em coral), com o saldo acima. */
export function PairBars({ data, height = 200 }: { data: PairPoint[]; height?: number }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-end gap-[clamp(4px,1.2vw,14px)]" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={i}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
            title={`${d.label}: receitas ${money(d.income)} · despesas ${money(d.expense)} · saldo ${money(d.balance)}`}
          >
            <span className={`tnum text-[11px] font-bold whitespace-nowrap ${d.balance < 0 ? "text-neg" : "text-muted"}`}>
              {d.balance >= 0 ? "+" : "−"}
              {plainInt(Math.abs(d.balance))}
            </span>
            <div className="flex h-[82%] w-full items-end justify-center gap-[3px]">
              <div className="max-w-[18px] flex-1 rounded-md bg-lime" style={{ height: pctOf(d.income, max) }} />
              <div
                className="max-w-[18px] flex-1 rounded-md"
                style={{ height: pctOf(d.expense, max), background: d.balance < 0 ? "var(--coral)" : "var(--ink)" }}
              />
            </div>
          </div>
        ))}
      </div>
      <Labels labels={data.map((d) => d.label)} gap={14} size={12} current={data.length - 1} />
    </div>
  );
}

export type StackPoint = { label: string; fixed: number; card: number; other: number };

export const STACK_COLORS = { fixed: "var(--lilac)", card: "var(--sky)", other: "var(--sun)" };

/** Barras empilhadas da composição: fixas (base), cartão, outras (topo). */
export function StackedBars({ data, height = 200 }: { data: StackPoint[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.fixed + d.card + d.other));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-end gap-[clamp(4px,1.2vw,14px)]" style={{ height }}>
        {data.map((d, i) => {
          const total = d.fixed + d.card + d.other;
          return (
            <div
              key={i}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              title={`${d.label}: fixas ${money(d.fixed)} · cartão ${money(d.card)} · outras ${money(d.other)}`}
            >
              <div className="flex w-full max-w-[34px] flex-col gap-[2px] overflow-hidden rounded-md" style={{ height: pctOf(total, max) }}>
                {d.other > 0 && <div style={{ flex: d.other, background: STACK_COLORS.other }} />}
                {d.card > 0 && <div style={{ flex: d.card, background: STACK_COLORS.card }} />}
                {d.fixed > 0 && <div style={{ flex: d.fixed, background: STACK_COLORS.fixed }} />}
              </div>
            </div>
          );
        })}
      </div>
      <Labels labels={data.map((d) => d.label)} gap={14} size={12} />
    </div>
  );
}

/** Barras simples (parcelas futuras, aportes). Com `showValues`, o valor fica acima. */
export function SimpleBars({
  data,
  height,
  color,
  showValues,
}: {
  data: { label: string; value: number }[];
  height: number;
  color: string;
  showValues?: boolean;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${d.label}: ${money(d.value)}`}>
            {showValues && (
              <span className="tnum text-[11px] font-semibold whitespace-nowrap text-muted">{d.value > 0 ? plainInt(d.value) : ""}</span>
            )}
            <div className="w-full rounded-lg" style={{ height: `calc(${pctOf(d.value, max)} * ${showValues ? 0.82 : 1})`, background: color }} />
          </div>
        ))}
      </div>
      <Labels labels={data.map((d) => d.label)} gap={8} />
    </div>
  );
}

/** Faixa de distribuição: 14px, raio pill, gap 3. */
export function Strip({ items, height = 14 }: { items: { color: string; value: number; name: string }[]; height?: number }) {
  return (
    <div className="flex gap-[3px] overflow-hidden rounded-full" style={{ height }}>
      {items.map((i) => (
        <span key={i.name} title={`${i.name}: ${money(i.value)}`} style={{ flex: i.value, background: i.color }} />
      ))}
    </div>
  );
}
