import type { Metadata } from "next";
import { deleteCard } from "@/app/actions/cards";
import { SimpleBars } from "@/components/bars";
import { CardForm } from "@/components/card-form";
import { ActionButton } from "@/components/confirm-button";
import { DialogButton } from "@/components/dialog";
import { Icon } from "@/components/icon";
import { NewTransactionButton } from "@/components/new-transaction";
import { PageHeader } from "@/components/page-header";
import { CARD_TONES, cardColor, cardToneKey } from "@/components/palette";
import { InvoiceRows } from "@/components/transaction-list";
import { Empty, Progress, StatTile, Tile, TileGrid, TileHead } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { type CardStatus, cardStatus, futureInstallments } from "@/lib/finance";
import { amount, percent } from "@/lib/format";
import { monthLabel, monthName, parseMonth } from "@/lib/months";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Cartões" };

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;

function CardMenu({ st }: { st: CardStatus }) {
  return (
    <DialogButton
      title="Editar cartão"
      label={`Opções do cartão ${st.card.name}`}
      className="flex size-8 flex-none items-center justify-center rounded-[10px] text-white/80 hover:bg-white/15 hover:text-white"
      trigger={<Icon name="dots-three" size={20} weight="bold" />}
      maxWidth={460}
    >
      <CardForm card={st.card} />
      <div className="border-t border-line pt-4">
        <ActionButton
          action={deleteCard.bind(null, st.card.id)}
          confirm={`Excluir o cartão ${st.card.name}? Todas as compras dele também serão excluídas.`}
          className="btn btn-danger w-full"
          formClassName="flex"
        >
          <Icon name="trash" size={16} weight="regular" />
          Excluir cartão
        </ActionButton>
      </div>
    </DialogButton>
  );
}

function UsageBar({ st }: { st: CardStatus }) {
  return (
    <Progress
      value={st.usage}
      height={8}
      track="rgba(255,255,255,.18)"
      color={st.usage >= 0.8 ? "var(--coral)" : "var(--lime)"}
    />
  );
}

function MainCard({ st, ym }: { st: CardStatus; ym: string }) {
  const hasLimit = st.card.credit_limit > 0;
  return (
    <Tile
      tone="none"
      span={2}
      className="flex min-h-[250px] flex-col justify-between gap-[22px] p-[26px] text-white"
      style={{ background: cardColor(st.card.color) }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-semibold tracking-[0.06em] uppercase opacity-70">{st.card.brand || "Cartão de crédito"}</span>
          <span className="truncate font-display text-[22px] leading-none font-bold">{st.card.name}</span>
        </div>
        <div className="flex flex-none items-center gap-1.5">
          {hasLimit && (
            <span className={`pill px-2.5 py-1.5 text-tile-ink ${st.usage >= 0.8 ? "bg-coral" : "bg-lime"}`}>
              {percent(st.usage)} do limite
            </span>
          )}
          <CardMenu st={st} />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] opacity-70">Fatura de {monthName(ym)}</span>
        <span className="num text-5xl tracking-[-0.03em]">{amount(st.invoiceTotal)}</span>
      </div>
      <div className="flex flex-col gap-2">
        {hasLimit && <UsageBar st={st} />}
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] opacity-85">
          <span>
            Fecha dia {st.card.closing_day} · vence dia {st.card.due_day}
          </span>
          {hasLimit && <span className="tnum">Disponível {amount(st.available)}</span>}
        </div>
      </div>
    </Tile>
  );
}

function CompactCard({ st }: { st: CardStatus }) {
  const hasLimit = st.card.credit_limit > 0;
  return (
    <Tile tone="none" className="flex flex-col justify-between gap-4 p-6 text-white" style={{ background: cardColor(st.card.color) }}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-semibold tracking-[0.06em] uppercase opacity-70">{st.card.brand || "Cartão de crédito"}</span>
          <span className="truncate font-display text-xl leading-none font-bold">{st.card.name}</span>
        </div>
        <CardMenu st={st} />
      </div>
      <span className="num text-[34px]">{amount(st.invoiceTotal)}</span>
      <div className="flex flex-col gap-2">
        {hasLimit && <UsageBar st={st} />}
        <span className="text-xs opacity-85">
          {hasLimit ? `${percent(st.usage)} · ` : ""}vence dia {st.card.due_day}
        </span>
      </div>
    </Tile>
  );
}

function InvoiceSection({ st, categories, single }: { st: CardStatus; categories: Category[]; single: boolean }) {
  return (
    <div className="flex flex-col">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 className="tile-title flex items-center gap-2.5">
          {!single && <span className="size-2.5 flex-none rounded-[3px]" style={{ background: cardColor(st.card.color) }} />}
          Fatura {st.card.name}
        </h2>
        <span className="tnum font-bold">{amount(st.invoiceTotal)}</span>
      </div>
      <InvoiceRows rows={st.invoice} categories={categories} emptyText="Nenhuma compra nesta fatura." />
    </div>
  );
}

export default async function CardsPage({ searchParams }: PageProps<"/cartoes">) {
  const ym = parseMonth((await searchParams).mes);
  const data = await loadFinance(ym, 0);
  const statuses = data.cards
    .map((c) => cardStatus(data, c, ym))
    .sort((a, b) => b.invoiceTotal - a.invoiceTotal || b.usage - a.usage);
  const invoiceTotal = statuses.reduce((a, c) => a + c.invoiceTotal, 0);
  const limitTotal = data.cards.reduce((a, c) => a + c.credit_limit, 0);
  const outstanding = statuses.reduce((a, c) => a + c.outstanding, 0);
  const future = futureInstallments(data, ym, 12);
  const futureTotal = future.reduce((a, f) => a + f.total, 0);
  const n = data.cards.length;
  const [main, ...rest] = statuses;

  // Sugere uma cor ainda não usada para o próximo cartão.
  const used = new Set(data.cards.map((c) => cardToneKey(c.color)));
  const nextTone = CARD_TONES.find((t) => !used.has(t)) ?? "navy";

  return (
    <>
      <PageHeader
        title="Cartões de crédito"
        subtitle="Compras entram na fatura certa, com parcelas nos meses seguintes"
        month={{ ym, basePath: "/cartoes" }}
      />

      <TileGrid>
        {main && <MainCard st={main} ym={ym} />}
        {rest.map((st) => (
          <CompactCard key={st.card.id} st={st} />
        ))}
        <DialogButton
          title="Novo cartão"
          maxWidth={460}
          className={`flex min-h-[160px] flex-col items-center justify-center gap-2.5 rounded-tile border-2 border-dashed border-line text-sm font-bold text-muted transition-colors hover:border-muted hover:text-ink ${
            n ? "" : "sm:col-span-2 lg:col-span-4"
          }`}
          trigger={
            <>
              <Icon name="plus-circle" size={34} weight="regular" />
              {n ? "Novo cartão" : "Cadastre seu primeiro cartão"}
            </>
          }
        >
          <CardForm defaultTone={nextTone} />
        </DialogButton>

        <StatTile
          label={`Faturas de ${monthLabel(ym, "short").slice(0, 3)}`}
          value={amount(invoiceTotal)}
          hint={`${n} ${n === 1 ? "cartão" : "cartões"}`}
        />
        <StatTile label="Limite total" value={amount(limitTotal)} hint={n ? joinNames(data.cards.map((c) => c.name)) : "Nenhum cartão"} />
        <StatTile
          tone="coral"
          label="Limite comprometido"
          value={amount(outstanding)}
          hint={limitTotal > 0 ? `${percent(outstanding / limitTotal)} do limite` : "Sem limite cadastrado"}
        />
        <StatTile tone="lilac" label="Parcelas futuras" value={amount(futureTotal)} hint="Próximos 12 meses" />

        {statuses.length > 0 && (
          <Tile span={2} className="flex flex-col gap-6 p-6">
            {statuses.map((st) => (
              <InvoiceSection key={st.card.id} st={st} categories={data.categories} single={statuses.length === 1} />
            ))}
            <NewTransactionButton preset={{ method: "credit_card" }} label="Nova compra no cartão" variant="soft" className="self-start" />
          </Tile>
        )}

        <Tile span={2} className="flex flex-col gap-3.5 self-start p-6">
          <TileHead title="Parcelas já comprometidas" aside={<span className="text-[13px] text-muted">12 meses</span>} />
          {futureTotal > 0 ? (
            <SimpleBars
              height={180}
              color="var(--lilac)"
              showValues
              data={future.map((f) => ({ label: monthLabel(f.ym, "short").slice(0, 3), value: f.total }))}
            />
          ) : (
            <Empty>Nenhuma parcela futura. Compras parceladas aparecem aqui mês a mês.</Empty>
          )}
        </Tile>
      </TileGrid>
    </>
  );
}
