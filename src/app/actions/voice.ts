"use server";

import { generateToken } from "@/lib/api-token";
import { dbError, done, fail, text } from "@/lib/form";
import { todayISO } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { buildRows, confirmation, parseVoice, type VoiceCard, type VoiceCategory } from "@/lib/voice";

export type TokenState = (ActionState & { token?: string }) | null;

/** Gera uma chave pessoal para o atalho do celular. A chave só é mostrada uma vez. */
export async function createVoiceToken(_: TokenState, fd: FormData): Promise<TokenState> {
  const name = text(fd, "name").slice(0, 60) || "Assistente de voz";
  const { token, prefix, hash } = generateToken();
  const supabase = await createClient();
  const { error } = await supabase.from("api_tokens").insert({ name, token_hash: hash, prefix });
  if (error) {
    if (/api_tokens/.test(error.message)) {
      return fail("Rode o supabase/schema.sql atualizado no SQL Editor do Supabase para ativar o assistente de voz.");
    }
    return dbError(error);
  }
  done();
  return { ok: true, token };
}

export async function revokeVoiceToken(id: string) {
  const supabase = await createClient();
  await supabase.from("api_tokens").delete().eq("id", id);
  done();
}

export type VoiceState = { ok: true; message: string; id: string; group: boolean } | { ok: false; error: string };

/** Registro pela tela /voz (usa a sessão do navegador, sem chave). */
export async function registerByVoice(spoken: string): Promise<VoiceState> {
  const supabase = await createClient();
  const [{ data: categories }, { data: cards }] = await Promise.all([
    supabase.from("categories").select("id, name, kind"),
    supabase.from("credit_cards").select("id, name, closing_day, due_day"),
  ]);
  const parsed = parseVoice(spoken, {
    categories: (categories ?? []) as VoiceCategory[],
    cards: (cards ?? []) as VoiceCard[],
    today: todayISO(),
  });
  if (!parsed.ok) return parsed;

  const rows = buildRows(parsed.entry);
  const { data, error } = await supabase.from("transactions").insert(rows).select("id");
  if (error || !data?.length) return { ok: false, error: `Não foi possível salvar: ${error?.message ?? "erro desconhecido"}` };
  done();
  return { ok: true, message: confirmation(parsed.entry), id: data[0].id, group: rows.length > 1 };
}
