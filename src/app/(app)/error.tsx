"use client";

import { Icon } from "@/components/icon";
import { btnPrimary } from "@/components/ui";

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const missingSchema = /schema cache|does not exist/i.test(error.message);

  return (
    <section className="flex max-w-[640px] flex-col items-start gap-4 rounded-tile bg-card p-7">
      <span className="flex size-11 items-center justify-center rounded-[14px] bg-coral text-tile-ink">
        <Icon name="warning-octagon" size={22} />
      </span>
      <h1 className="font-display text-[30px] leading-none font-extrabold tracking-[-0.02em]">
        {missingSchema ? "O banco de dados ainda não foi configurado" : "Algo deu errado"}
      </h1>
      <p className="text-[15px] text-muted">
        {missingSchema
          ? "Rode o arquivo supabase/schema.sql no SQL Editor do Supabase e tente de novo."
          : "Não foi possível carregar seus dados. Tente novamente em instantes."}
      </p>
      {process.env.NODE_ENV === "development" && <p className="rounded-sub bg-soft px-4 py-3 text-[13px] text-muted">{error.message}</p>}
      <button onClick={() => retry()} className={btnPrimary}>
        Tentar novamente
      </button>
    </section>
  );
}
