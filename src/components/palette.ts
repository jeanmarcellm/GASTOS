import { UNCATEGORIZED } from "@/lib/finance";
import type { InvestmentType } from "@/lib/types";
import type { IconName } from "./icon";

/**
 * Paleta Bento para categorias e cartões.
 * Novos registros guardam a chave ("lilac", "navy"...) na coluna `color`.
 * Registros antigos (hex livre) são convertidos para o tom mais próximo,
 * para que tudo siga o tema claro/escuro.
 */

export const PASTELS = ["lime", "coral", "lilac", "sky", "sun", "mint", "sand"] as const;
export type Pastel = (typeof PASTELS)[number];

export const PASTEL_LABELS: Record<Pastel, string> = {
  lime: "Lima",
  coral: "Coral",
  lilac: "Lilás",
  sky: "Céu",
  sun: "Sol",
  mint: "Menta",
  sand: "Areia",
};

export const CARD_TONES = ["navy", "teal", "plum", "wine", "graphite"] as const;
export type CardTone = (typeof CARD_TONES)[number];

export const CARD_TONE_LABELS: Record<CardTone, string> = {
  navy: "Marinho",
  teal: "Petróleo",
  plum: "Ameixa",
  wine: "Vinho",
  graphite: "Grafite",
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = Number.parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return { h, s, l };
}

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

function nearest<T extends string>(hue: number, table: [T, number][]): T {
  return table.reduce((best, cur) => (hueDistance(hue, cur[1]) < hueDistance(hue, best[1]) ? cur : best))[0];
}

/** Cores padrão por nome (categorias criadas pelo schema). */
const NAME_TONES: Record<string, Pastel> = {
  moradia: "lilac",
  mercado: "sky",
  "contas e servicos": "sun",
  transporte: "mint",
  saude: "lime",
  educacao: "lilac",
  pets: "sand",
  restaurantes: "sun",
  lazer: "coral",
  compras: "mint",
  assinaturas: "sand",
  viagem: "sky",
  presentes: "coral",
  outros: "sand",
  salario: "lime",
  freelance: "mint",
  freela: "mint",
  rendimentos: "lilac",
  "outras receitas": "sand",
};

const PASTEL_HUES: [Pastel, number][] = [
  ["coral", 10],
  ["sun", 45],
  ["lime", 75],
  ["mint", 150],
  ["sky", 200],
  ["lilac", 255],
  ["coral", 330],
];

export function pastelKey(color: string | null | undefined, name?: string): Pastel {
  if (color && (PASTELS as readonly string[]).includes(color)) return color as Pastel;
  if (!color || color === UNCATEGORIZED.color) return "sand";
  if (name && NAME_TONES[normalize(name)]) return NAME_TONES[normalize(name)];
  const hsl = hexToHsl(color);
  if (!hsl || hsl.s < 0.25) return "sand";
  return nearest(hsl.h, PASTEL_HUES);
}

/** Cor (CSS) de uma categoria: sempre um pastel do tema. Texto por cima: `text-tile-ink`. */
export const catColor = (color: string | null | undefined, name?: string) => `var(--${pastelKey(color, name)})`;

const CARD_HUES: [CardTone, number][] = [
  ["wine", 0],
  ["teal", 120],
  ["teal", 180],
  ["navy", 235],
  ["plum", 290],
  ["wine", 345],
];

export function cardToneKey(color: string | null | undefined): CardTone {
  if (color && (CARD_TONES as readonly string[]).includes(color)) return color as CardTone;
  const hsl = color ? hexToHsl(color) : null;
  if (!hsl) return "navy";
  if (hsl.s < 0.2) return "graphite";
  return nearest(hsl.h, CARD_HUES);
}

/** Cor (CSS) de um cartão: tom escuro, texto branco por cima. */
export const cardColor = (color: string | null | undefined) => `var(--${cardToneKey(color)})`;

const ICON_RULES: [RegExp, IconName][] = [
  [/morad|aluguel|casa|condom/, "house"],
  [/mercado|supermerc|feira/, "shopping-cart"],
  [/transporte|uber|carro|combust|onibus/, "bus"],
  [/restaurante|delivery|aliment|comida|lanche/, "fork-knife"],
  [/lazer|cinema|diversao/, "film-slate"],
  [/saude|farmacia|medic/, "first-aid"],
  [/assinatura|streaming/, "television"],
  [/educa|escola|curso/, "graduation-cap"],
  [/pet/, "paw-print"],
  [/compras|roupa|loja/, "shopping-bag"],
  [/viagem|passage/, "airplane"],
  [/presente/, "gift"],
  [/conta|servico|luz|energia|internet/, "lightning"],
  [/salario/, "briefcase"],
  [/freela/, "laptop"],
  [/rendimento|juros|dividend/, "chart-line-up"],
  [/receita/, "coins"],
];

/** Ícone por categoria, a partir do nome. */
export function catIcon(name: string | null | undefined): IconName {
  if (!name) return "tag";
  const n = normalize(name);
  return ICON_RULES.find(([re]) => re.test(n))?.[1] ?? "tag";
}

export const INVESTMENT_ICONS: Record<InvestmentType, IconName> = {
  reserva: "shield-check",
  renda_fixa: "coins",
  tesouro: "bank",
  acoes: "chart-line-up",
  fii: "buildings",
  fundos: "chart-line-up",
  cripto: "coins",
  previdencia: "piggy-bank",
  exterior: "globe",
  outros: "tag",
};

export const INVESTMENT_SHORT: Record<InvestmentType, string> = {
  reserva: "Reserva",
  renda_fixa: "Renda fixa",
  tesouro: "Tesouro",
  acoes: "Ações",
  fii: "FIIs",
  fundos: "Fundos",
  cripto: "Cripto",
  previdencia: "Previdência",
  exterior: "Exterior",
  outros: "Outros",
};
