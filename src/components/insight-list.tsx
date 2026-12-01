import type { Insight, InsightLevel } from "@/lib/insights";
import { IconBox } from "./ui";
import type { IconName } from "./icon";

export const INSIGHT_LEVELS: Record<InsightLevel, { icon: IconName; color: string; label: string }> = {
  danger: { icon: "warning-octagon", color: "var(--coral)", label: "Alerta" },
  warning: { icon: "warning", color: "var(--sun)", label: "Atenção" },
  info: { icon: "info", color: "var(--sky)", label: "Informação" },
  positive: { icon: "check-circle", color: "var(--lime)", label: "Bom sinal" },
};

/** Alertas em caixas `--soft` com quadrado de ícone por nível. */
export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {insights.map((i) => {
        const level = INSIGHT_LEVELS[i.level];
        return (
          <li key={i.id} className="flex items-start gap-3.5 rounded-sub bg-soft p-3.5">
            <IconBox icon={level.icon} color={level.color} size={40} iconSize={20} />
            <div className="flex min-w-0 flex-col gap-[3px]">
              <span className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">{level.label}</span>
              <p className="text-[15px] leading-snug font-bold">{i.title}</p>
              <p className="text-sm leading-[1.45] text-muted">{i.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
