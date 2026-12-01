import Link from "next/link";
import { addMonths, currentMonth, monthLabel } from "@/lib/months";
import { Icon } from "./icon";

const arrow = "flex size-9 items-center justify-center rounded-full transition-colors hover:bg-soft";

/** Seletor de mês em pill (`--card`). O rótulo volta para o mês atual quando outro está aberto. */
export function MonthNav({ ym, basePath, query = {} }: { ym: string; basePath: string; query?: Record<string, string> }) {
  const href = (m?: string) => {
    const params = new URLSearchParams(query);
    if (m) params.set("mes", m);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const isCurrent = ym === currentMonth();
  return (
    <div className="flex items-center gap-1 rounded-full bg-card p-1 text-sm font-semibold">
      <Link href={href(addMonths(ym, -1))} className={arrow} aria-label="Mês anterior">
        <Icon name="caret-left" size={16} weight="regular" />
      </Link>
      {isCurrent ? (
        <span className="min-w-[124px] px-1 text-center">{monthLabel(ym)}</span>
      ) : (
        <Link href={href()} className="min-w-[124px] px-1 text-center hover:underline" title="Voltar para o mês atual">
          {monthLabel(ym)}
        </Link>
      )}
      <Link href={href(addMonths(ym, 1))} className={arrow} aria-label="Próximo mês">
        <Icon name="caret-right" size={16} weight="regular" />
      </Link>
    </div>
  );
}
