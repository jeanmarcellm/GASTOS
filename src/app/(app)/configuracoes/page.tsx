import type { Metadata } from "next";
import { headers } from "next/headers";
import { createCategory, deleteCategory, updateCategory, updateProfile } from "@/app/actions/settings";
import { ActionForm } from "@/components/action-form";
import { CategoryRow } from "@/components/category-row";
import { ActionButton } from "@/components/confirm-button";
import { DialogButton } from "@/components/dialog";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { PASTELS, PASTEL_LABELS, catColor, catIcon, pastelKey } from "@/components/palette";
import { Swatches } from "@/components/swatches";
import { VoiceSettings, type VoiceToken } from "@/components/voice-settings";
import { Empty, Field, Tile, TileGrid, btnTile, inputCls } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { currentMonth } from "@/lib/months";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Configurações" };

const pastelOptions = PASTELS.map((p) => ({ value: p, label: PASTEL_LABELS[p], color: `var(--${p})` }));

export default async function SettingsPage() {
  const supabase = await createClient();
  const [data, user, tokensRes, h] = await Promise.all([
    loadFinance(currentMonth(), 0),
    getCurrentUser(),
    supabase.from("api_tokens").select("id, name, prefix, created_at, last_used_at").order("created_at"),
    headers(),
  ]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const endpoint = `${proto}://${host}/api/voz`;
  const expense = data.categories.filter((c) => c.kind === "expense");
  const income = data.categories.filter((c) => c.kind === "income");
  const name = data.profile.full_name || user?.email || "";

  // Sugere a cor menos usada para a próxima categoria.
  const usage = new Map<string, number>(PASTELS.map((p) => [p, 0]));
  data.categories.forEach((c) => {
    const k = pastelKey(c.color, c.name);
    usage.set(k, (usage.get(k) ?? 0) + 1);
  });
  const nextColor = [...usage.entries()].sort((a, b) => a[1] - b[1])[0][0];

  return (
    <>
      <PageHeader title="Configurações" subtitle="Seu perfil, renda e categorias de gastos" />

      <TileGrid>
        <div className="flex min-w-0 flex-col gap-3.5 self-start">
          <Tile className="flex flex-col gap-3.5 p-6">
            <div className="flex items-center gap-3">
              <span className="flex size-[52px] items-center justify-center rounded-full bg-lilac font-display text-xl font-extrabold text-tile-ink">
                {name.charAt(0).toUpperCase() || "?"}
              </span>
              <h2 className="tile-title">Perfil</h2>
            </div>
            <ActionForm action={updateProfile} submitLabel="Salvar">
              <Field label="E-mail">
                <input value={user?.email ?? ""} disabled className={inputCls} />
              </Field>
              <Field label="Nome">
                <input name="full_name" defaultValue={data.profile.full_name ?? ""} maxLength={80} className={inputCls} />
              </Field>
              <Field label="Renda mensal fixa">
                <input
                  name="monthly_income"
                  inputMode="decimal"
                  defaultValue={data.profile.monthly_income.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  className={`${inputCls} tnum font-bold`}
                />
              </Field>
              <p className="text-xs leading-normal text-muted">
                Rendas variáveis (freelas, bônus) entram em Lançamentos como receita extra.
              </p>
            </ActionForm>
          </Tile>

          <Tile tone="sun" className="flex flex-col gap-3 p-6">
            <h2 className="tile-title">Nova categoria</h2>
            <ActionForm
              action={createCategory}
              submitLabel="Criar"
              submitClassName={`${btnTile} w-full`}
              messageClassName="text-tile-ink"
              className="flex flex-col gap-3"
            >
              <input name="name" required maxLength={60} placeholder="Nome" aria-label="Nome" className="input input-tile" />
              <div className="grid grid-cols-2 gap-2">
                <select name="kind" defaultValue="expense" aria-label="Tipo" className="input input-tile">
                  <option value="expense">Despesa</option>
                  <option value="income">Receita</option>
                </select>
                <select name="nature" defaultValue="lifestyle" aria-label="Natureza" className="input input-tile">
                  <option value="lifestyle">Estilo de vida</option>
                  <option value="essential">Necessidade</option>
                </select>
              </div>
              <input
                name="monthly_budget"
                inputMode="decimal"
                placeholder="Limite mensal (opcional)"
                aria-label="Limite mensal"
                className="input input-tile tnum"
              />
              <Swatches
                name="color"
                defaultValue={nextColor}
                size={28}
                options={pastelOptions}
                className="[&_label]:ring-offset-sun [&_label]:outline-1 [&_label]:outline-[rgba(23,23,26,.15)]"
              />
            </ActionForm>
          </Tile>
        </div>

        <Tile span={3} className="flex flex-col self-start p-6">
          <h2 className="tile-title">Categorias de despesa</h2>
          <p className="mt-1.5 mb-3 max-w-[64ch] text-sm text-muted">
            Defina se cada categoria é necessidade ou estilo de vida (usado na regra 50/30/20) e, se quiser, um limite mensal para
            receber alertas. As alterações são salvas automaticamente.
          </p>
          {expense.length ? (
            <ul>
              {expense.map((c) => (
                <CategoryRow key={c.id} category={c} />
              ))}
            </ul>
          ) : (
            <Empty>Nenhuma categoria de despesa. Crie a primeira ao lado.</Empty>
          )}

          <h2 className="tile-title mt-[22px] mb-2.5">Categorias de receita</h2>
          {income.length ? (
            <div className="flex flex-wrap gap-2.5">
              {income.map((c) => (
                <DialogButton
                  key={c.id}
                  title="Editar categoria"
                  maxWidth={420}
                  label={`Editar ${c.name}`}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-tile-ink transition-opacity hover:opacity-85"
                  style={{ background: catColor(c.color, c.name) }}
                  trigger={
                    <>
                      <Icon name={catIcon(c.name)} size={16} />
                      {c.name}
                    </>
                  }
                >
                  <ActionForm action={updateCategory.bind(null, c.id)} submitLabel="Salvar">
                    <Field label="Nome">
                      <input name="name" defaultValue={c.name} required maxLength={60} className={inputCls} />
                    </Field>
                    <div>
                      <span className="field-label">Cor</span>
                      <Swatches name="color" defaultValue={pastelKey(c.color, c.name)} options={pastelOptions} />
                    </div>
                  </ActionForm>
                  <div className="border-t border-line pt-4">
                    <ActionButton
                      action={deleteCategory.bind(null, c.id)}
                      confirm={`Excluir a categoria "${c.name}"? Os lançamentos dela ficarão sem categoria.`}
                      className="btn btn-danger w-full"
                      formClassName="flex"
                    >
                      <Icon name="trash" size={16} weight="regular" />
                      Excluir categoria
                    </ActionButton>
                  </div>
                </DialogButton>
              ))}
            </div>
          ) : (
            <Empty>Nenhuma categoria de receita.</Empty>
          )}
        </Tile>

        <VoiceSettings endpoint={endpoint} tokens={(tokensRes.data ?? []) as VoiceToken[]} ready={!tokensRes.error} />
      </TileGrid>
    </>
  );
}
