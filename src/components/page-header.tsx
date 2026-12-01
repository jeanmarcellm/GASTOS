import type { ReactNode } from "react";
import { MonthNav } from "./month-nav";
import { NewTransactionButton } from "./new-transaction";

/**
 * Header das telas logadas: título (Bricolage 30/800) e subtítulo à esquerda;
 * seletor de mês e "Novo lançamento" à direita (no celular, o "+" fica na barra inferior).
 */
export function PageHeader({
  title,
  subtitle,
  month,
  aside,
}: {
  title: string;
  subtitle?: ReactNode;
  month?: { ym: string; basePath: string; query?: Record<string, string> };
  aside?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="font-display text-[30px] leading-none font-extrabold tracking-[-0.02em]">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {aside}
        {month && <MonthNav {...month} />}
        <NewTransactionButton className="hidden lg:inline-flex" />
      </div>
    </header>
  );
}
