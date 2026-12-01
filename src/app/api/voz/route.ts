import { revalidatePath } from "next/cache";
import { hashToken } from "@/lib/api-token";
import { todayISO } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";
import { buildRows, confirmation, parseVoice, type VoiceCard, type VoiceCategory } from "@/lib/voice";

/**
 * POST /api/voz — registro por voz a partir de atalhos (Siri, HTTP Shortcuts...).
 *
 * Autenticação: `Authorization: Bearer <chave>` (gerada em Configurações).
 * Corpo: JSON `{ "texto": "45 e 90 no mercado no pix" }`, formulário com `texto`, ou texto puro.
 * Resposta: texto curto para o assistente ler em voz alta. Com `Accept: application/json`, JSON.
 */
export async function POST(request: Request) {
  const wantsJson = (request.headers.get("accept") ?? "").includes("application/json");
  const reply = (status: number, message: string, extra: Record<string, unknown> = {}) =>
    wantsJson
      ? Response.json({ ok: status < 300, mensagem: message, ...extra }, { status })
      : new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

  const auth = request.headers.get("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply(401, "Falta a chave do assistente. Gere uma em Configurações do Gastos.");

  const spoken = (await readText(request)).slice(0, 500);
  if (!spoken.trim()) return reply(400, "Não recebi nenhum texto.");

  const hash = hashToken(token);
  const supabase = await createClient();
  const { data: ctx, error: ctxError } = await supabase.rpc("api_token_context", { p_token_hash: hash });
  if (ctxError) return reply(500, "O assistente de voz ainda não foi ativado no banco de dados.");
  if (!ctx) return reply(401, "Chave inválida ou revogada. Gere uma nova em Configurações do Gastos.");

  const parsed = parseVoice(spoken, {
    categories: (ctx.categories ?? []) as VoiceCategory[],
    cards: (ctx.cards ?? []) as VoiceCard[],
    today: todayISO(),
  });
  if (!parsed.ok) return reply(422, parsed.error);

  const rows = buildRows(parsed.entry);
  const { error } = await supabase.rpc("api_create_transactions", { p_token_hash: hash, p_rows: rows });
  if (error) return reply(500, "Não consegui salvar o lançamento. Tente de novo.");

  revalidatePath("/", "layout");
  const e = parsed.entry;
  return reply(201, confirmation(e), {
    lancamento: {
      tipo: e.kind === "income" ? "receita" : "gasto",
      valor: e.amount,
      descricao: e.description,
      categoria: e.category?.name ?? null,
      forma: e.method,
      cartao: e.card?.name ?? null,
      parcelas: e.installments,
      data: e.date,
    },
  });
}

async function readText(request: Request): Promise<string> {
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("multipart/form-data")) {
      const fd = await request.formData();
      return String(fd.get("texto") ?? fd.get("text") ?? "");
    }
    const raw = await request.text();
    if (type.includes("json")) {
      try {
        const body = JSON.parse(raw);
        return typeof body === "string" ? body : String(body?.texto ?? body?.text ?? "");
      } catch {
        return raw;
      }
    }
    if (type.includes("x-www-form-urlencoded")) {
      const field = new URLSearchParams(raw);
      const value = field.get("texto") ?? field.get("text");
      if (value != null) return value;
    }
    return raw;
  } catch {
    return "";
  }
}
