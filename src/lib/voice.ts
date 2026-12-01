/**
 * Interpreta frases ditas ao assistente de voz ("45 e 90 no mercado no pix",
 * "300 no cartão nubank em 3 vezes tênis", "recebi 850 de freela") e monta
 * as linhas de `transactions` com as mesmas regras do formulário.
 */
import { splitInstallments } from "./finance";
import { PAYMENT_METHODS, money, parseAmount } from "./format";
import { addMonths, invoiceMonth, monthStart, toYm } from "./months";
import type { PaymentMethod } from "./types";

export type VoiceCategory = { id: string; name: string; kind: "expense" | "income" };
export type VoiceCard = { id: string; name: string; closing_day: number; due_day: number };

export type VoiceEntry = {
  kind: "expense" | "income";
  amount: number;
  description: string;
  category: VoiceCategory | null;
  method: PaymentMethod;
  card: VoiceCard | null;
  installments: number;
  date: string;
  /** "ontem", "anteontem" ou null (hoje). */
  dateWord: string | null;
};

export type VoiceResult = { ok: true; entry: VoiceEntry } | { ok: false; error: string };

export const VOICE_EXAMPLE = "45 e 90 no mercado no pix";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

const singular = (s: string) => (s.length > 3 && s.endsWith("s") ? s.slice(0, -1) : s);

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9,
  dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17,
  dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70,
  oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300,
  quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900, mil: 1000,
};

const CURRENCY = new Set(["reais", "real", "conto", "contos", "pila", "pilas"]);
const INSTALLMENT_WORDS = new Set(["vezes", "vez", "parcelas", "parcela", "x"]);
const INCOME_WORDS = new Set(["recebi", "ganhei", "entrou", "entraram", "receita", "recebimento", "caiu"]);
const LEAD_FILLERS = new Set([
  "gastei", "paguei", "comprei", "recebi", "ganhei", "registrar", "registra", "registre", "lancar", "lanca", "lance",
  "anotar", "anota", "anote", "gasto", "despesa", "receita", "foi", "hoje", "ok", "entao",
]);
const PREPS = new Set(["no", "na", "nos", "nas", "em", "de", "do", "da", "dos", "das", "com", "pelo", "pela", "por", "o", "a", "os", "as", "para", "pra", "via", "e", "um", "uma"]);
const GENERIC_CARD_WORDS = new Set(["cartao", "de", "do", "da", "credito", "o", "a", "meu", "minha"]);

/** Palavras que levam a uma categoria, pela ordem de prioridade. `match` é testado no nome da categoria. */
const CATEGORY_RULES: { match: RegExp; words: string[] }[] = [
  { match: /mercado|supermerc/, words: ["mercado", "supermercado", "feira", "padaria", "acougue", "hortifruti", "sacolao", "atacadao"] },
  { match: /transporte/, words: ["uber", "taxi", "onibus", "metro", "gasolina", "combustivel", "posto", "estacionamento", "pedagio", "trem", "passagem", "etanol", "alcool"] },
  { match: /restaurante|aliment/, words: ["restaurante", "almoco", "jantar", "lanche", "ifood", "pizza", "cafe", "delivery", "hamburguer", "lanchonete", "sorvete", "bar", "cerveja"] },
  { match: /saude/, words: ["farmacia", "remedio", "medico", "consulta", "dentista", "exame", "hospital", "academia"] },
  { match: /conta|servico/, words: ["luz", "agua", "energia", "internet", "gas", "telefone", "celular"] },
  { match: /morad|casa/, words: ["aluguel", "condominio", "iptu", "luz", "agua", "energia", "gas", "reforma"] },
  { match: /assinatura/, words: ["netflix", "spotify", "streaming", "assinatura", "prime", "disney", "youtube"] },
  { match: /lazer/, words: ["cinema", "show", "festa", "balada", "teatro", "jogo", "passeio", "ingresso"] },
  { match: /educa/, words: ["curso", "livro", "escola", "faculdade", "mensalidade", "material"] },
  { match: /pet/, words: ["racao", "veterinario", "petshop", "pet", "banho"] },
  { match: /compra/, words: ["roupa", "tenis", "sapato", "loja", "shopping", "camisa", "calca"] },
  { match: /viage/, words: ["hotel", "viagem", "airbnb", "hospedagem", "passagem"] },
  { match: /presente/, words: ["presente", "presentes", "aniversario"] },
  { match: /salario/, words: ["salario", "pagamento"] },
  { match: /freela/, words: ["freela", "freelance", "projeto", "job", "bico"] },
  { match: /rendimento/, words: ["rendimento", "rendimentos", "juros", "dividendo", "dividendos"] },
];

const SAID_METHODS: Record<string, PaymentMethod> = {
  pix: "pix",
  debito: "debit",
  dinheiro: "cash",
  especie: "cash",
  boleto: "boleto",
  credito: "credit_card",
  cartao: "credit_card",
};

const isDigits = (t: string) => /^\d+(?:[.,]\d+)*$/.test(t);

function shiftDate(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Lê números por extenso a partir de `start`. Retorna valor e quantos tokens usou. */
function readWords(n: string[], start: number): { value: number; used: number } | null {
  let total = 0;
  let current = 0;
  let i = start;
  let any = false;
  while (i < n.length) {
    const v = NUMBER_WORDS[n[i]];
    if (v !== undefined) {
      if (v === 1000) {
        total += (current || 1) * 1000;
        current = 0;
      } else current += v;
      any = true;
      i++;
    } else if (any && n[i] === "e" && NUMBER_WORDS[n[i + 1]] !== undefined && !CURRENCY.has(n[i - 1])) {
      i++;
    } else break;
  }
  return any ? { value: total + current, used: i - start } : null;
}

export function parseVoice(
  text: string,
  ctx: { categories: VoiceCategory[]; cards: VoiceCard[]; today: string },
): VoiceResult {
  const raw = text
    .replace(/R\$\s*/gi, "R$ ")
    .replace(/(\d)\s*(reais|real)\b/gi, "$1 $2")
    .split(/\s+/)
    .map((t) => t.replace(/^[("'“]+|[)"'”!?;:]+$/g, "").replace(/[.,]+$/, ""))
    .filter(Boolean);
  if (!raw.length) return { ok: false, error: `Não ouvi nada. Tente algo como: "${VOICE_EXAMPLE}".` };

  const n = raw.map(norm);
  const used = new Array(raw.length).fill(false);
  const take = (...idx: number[]) => idx.forEach((i) => (used[i] = true));

  // Data
  let date = ctx.today;
  let dateWord: string | null = null;
  n.forEach((t, i) => {
    if (t === "ontem" || t === "anteontem") {
      date = shiftDate(ctx.today, t === "ontem" ? -1 : -2);
      dateWord = t;
      take(i);
    }
    if (t === "hoje") take(i);
  });

  // Parcelas (antes do valor, para "3 vezes" não virar o valor)
  let installments = 1;
  for (let i = 0; i < n.length; i++) {
    if (used[i]) continue;
    const short = /^(\d{1,2})x$/.exec(n[i]);
    if (short) {
      installments = Number(short[1]);
      take(i);
      continue;
    }
    if (INSTALLMENT_WORDS.has(n[i + 1] ?? "") && (isDigits(n[i]) || NUMBER_WORDS[n[i]] !== undefined)) {
      installments = isDigits(n[i]) ? Number(n[i]) : NUMBER_WORDS[n[i]];
      take(i, i + 1);
      continue;
    }
    if ((n[i] === "parcelado" || n[i] === "parcelada") && n[i + 1] === "em" && isDigits(n[i + 2] ?? "")) {
      installments = Number(n[i + 2]);
      take(i, i + 1, i + 2);
    }
    if ((n[i] === "a" || n[i] === "à") && n[i + 1] === "vista") take(i, i + 1);
    if (n[i] === "avista") take(i);
  }
  installments = Math.min(24, Math.max(1, installments || 1));

  // Valor: primeiro número com dígitos; se não houver, número por extenso
  let amount = NaN;
  let end = -1;
  for (let i = 0; i < n.length && Number.isNaN(amount); i++) {
    if (used[i] || !isDigits(n[i])) continue;
    amount = parseAmount(raw[i]);
    take(i);
    end = i;
    if (i > 0 && n[i - 1] === "r$") take(i - 1);
  }
  if (Number.isNaN(amount)) {
    for (let i = 0; i < n.length; i++) {
      if (used[i]) continue;
      const w = readWords(n, i);
      if (!w) continue;
      const lonely = w.used === 1 && w.value === 1 && !CURRENCY.has(n[i + 1] ?? "");
      if (lonely) continue; // "um café" não é R$ 1
      amount = w.value;
      for (let k = i; k < i + w.used; k++) take(k);
      end = i + w.used - 1;
      break;
    }
  }
  if (!(amount > 0)) return { ok: false, error: `Não entendi o valor. Tente algo como: "${VOICE_EXAMPLE}".` };

  // "reais", "e 90 (centavos)"
  if (end >= 0) {
    let j = end + 1;
    if (CURRENCY.has(n[j] ?? "")) take(j++);
    if (n[j] === "e" && Number.isInteger(amount)) {
      const cents = isDigits(n[j + 1] ?? "") && n[j + 1].length <= 2 ? { value: Number(n[j + 1]), used: 1 } : readWords(n, j + 1);
      if (cents && cents.value < 100) {
        amount += cents.value / 100;
        for (let k = j; k <= j + cents.used; k++) take(k);
        j += cents.used + 1;
        if (n[j] === "centavos" || n[j] === "centavo") take(j);
      }
    }
  }
  amount = Math.round(amount * 100) / 100;

  // Forma de pagamento e cartão
  let method: PaymentMethod | null = null;
  let card: VoiceCard | null = null;
  n.forEach((t, i) => {
    if (used[i]) return;
    const said = SAID_METHODS[t];
    if (!said) return;
    if (said !== "credit_card" || !method) method = said;
    take(i);
  });
  for (const c of ctx.cards) {
    const words = norm(c.name)
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !GENERIC_CARD_WORDS.has(w));
    const hits = n.map((t, i) => (!used[i] && words.includes(t) ? i : -1)).filter((i) => i >= 0);
    if (hits.length) {
      card = c;
      method = "credit_card";
      take(...hits);
      break;
    }
  }

  // Tipo e categoria
  const incomeSaid = n.some((t) => INCOME_WORDS.has(t));
  const free = n.map((t, i) => (used[i] ? "" : t));
  const phrase = ` ${free.filter(Boolean).map(singular).join(" ")} `;
  const findCategory = (kind: "expense" | "income") => {
    const cats = ctx.categories.filter((c) => c.kind === kind);
    const byName = cats.find((c) => {
      const name = norm(c.name).split(/\s+/).map(singular).join(" ");
      return name.length >= 3 && phrase.includes(` ${name} `);
    });
    if (byName) return byName;
    for (const t of free) {
      if (!t) continue;
      for (const rule of CATEGORY_RULES) {
        if (!rule.words.includes(t) && !rule.words.includes(singular(t))) continue;
        const cat = cats.find((c) => rule.match.test(norm(c.name)));
        if (cat) return cat;
      }
    }
    return null;
  };

  let kind: "expense" | "income" = incomeSaid ? "income" : "expense";
  let category = findCategory(kind);
  if (!category && !incomeSaid && !method) {
    const income = findCategory("income");
    if (income) {
      kind = "income";
      category = income;
    }
  }

  if (kind === "income") {
    method = "transfer";
    card = null;
    installments = 1;
  } else if (method === "credit_card" && !card) {
    if (ctx.cards.length === 1) card = ctx.cards[0];
    else if (ctx.cards.length === 0) return { ok: false, error: "Você ainda não tem cartão cadastrado. Cadastre em Cartões ou diga outra forma de pagamento." };
    else return { ok: false, error: `Qual cartão? Diga o nome dele, por exemplo: "no cartão ${ctx.cards[0].name}".` };
  }
  if (method !== "credit_card") installments = 1;

  // Descrição: o que sobrou, sem preposições soltas e palavras de comando
  for (let i = n.length - 2; i >= 0; i--) {
    if (!used[i] && PREPS.has(n[i]) && used[i + 1]) used[i] = true;
  }
  const rest = raw.map((t, i) => ({ t, k: n[i], i })).filter((x) => !used[x.i]);
  while (rest.length && (LEAD_FILLERS.has(rest[0].k) || PREPS.has(rest[0].k) || INCOME_WORDS.has(rest[0].k))) rest.shift();
  while (rest.length && PREPS.has(rest[rest.length - 1].k)) rest.pop();
  let description = rest.map((x) => x.t).join(" ").slice(0, 120);
  if (!description) description = category?.name ?? (kind === "income" ? "Receita por voz" : "Gasto por voz");
  description = description.charAt(0).toUpperCase() + description.slice(1);

  return {
    ok: true,
    entry: {
      kind,
      amount,
      description,
      category,
      method: method ?? "pix",
      card,
      installments,
      date,
      dateWord,
    },
  };
}

export type TransactionRow = {
  kind: "expense" | "income";
  description: string;
  date: string;
  category_id: string | null;
  notes: string;
  amount: number;
  payment_method: PaymentMethod;
  credit_card_id: string | null;
  reference_month: string;
  installment_number: number;
  installments_total: number;
  group_id: string;
};

/** Linhas de `transactions` (uma por parcela no cartão), como o formulário faz. */
export function buildRows(e: VoiceEntry): TransactionRow[] {
  const base = {
    kind: e.kind,
    description: e.description,
    date: e.date,
    category_id: e.category?.id ?? null,
    notes: "Registrado por voz",
  };
  if (e.kind === "expense" && e.method === "credit_card" && e.card) {
    const first = invoiceMonth(e.date, e.card.closing_day, e.card.due_day);
    const groupId = crypto.randomUUID();
    return splitInstallments(e.amount, e.installments).map((value, i) => ({
      ...base,
      amount: value,
      payment_method: "credit_card" as PaymentMethod,
      credit_card_id: e.card!.id,
      reference_month: monthStart(addMonths(first, i)),
      installment_number: i + 1,
      installments_total: e.installments,
      group_id: groupId,
    }));
  }
  return [
    {
      ...base,
      amount: e.amount,
      payment_method: (e.kind === "income" ? "transfer" : e.method) as PaymentMethod,
      credit_card_id: null,
      reference_month: monthStart(toYm(e.date)),
      installment_number: 1,
      installments_total: 1,
      group_id: crypto.randomUUID(),
    },
  ];
}

const SPOKEN_METHOD: Partial<Record<PaymentMethod, string>> = {
  pix: "no Pix",
  debit: "no débito",
  cash: "em dinheiro",
  boleto: "no boleto",
};

/** Frase curta de confirmação, para o assistente ler em voz alta. */
export function confirmation(e: VoiceEntry) {
  const where = e.category ? `em ${e.category.name}` : "sem categoria";
  const when = e.dateWord ? `, ${e.dateWord}` : "";
  if (e.kind === "income") return `Receita de ${money(e.amount)} ${where} registrada${when}.`;
  if (e.method === "credit_card" && e.card) {
    const parts = e.installments > 1 ? ` em ${e.installments}x` : "";
    return `Compra de ${money(e.amount)}${parts} no ${e.card.name}, ${where}, registrada${when}.`;
  }
  return `Gasto de ${money(e.amount)} ${where}, ${SPOKEN_METHOD[e.method] ?? PAYMENT_METHODS[e.method]}, registrado${when}.`;
}
