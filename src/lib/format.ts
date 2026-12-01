import type { InvestmentType, PaymentMethod } from "./types";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const pct = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

const brlRound = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

const dec = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

export const money = (value: number) => brl.format(value || 0);
/** Valor sem "R$", com centavos: "1.842,30" (números dos blocos). */
export const amount = (value: number) => dec.format(value || 0).replace("-", "−");
/** Inteiro sem "R$": "8.955". */
export const plainInt = (value: number) => int.format(Math.round(value || 0)).replace("-", "−");
/** Partes do valor de destaque: sinal, "R$ 1.842" e ",30". */
export function moneyParts(value: number) {
  const [whole, cents] = dec.format(Math.abs(value || 0)).split(",");
  return { sign: value < 0 ? "−" : "", whole: `R$ ${whole}`, cents: `,${cents}` };
}
/** Sem centavos, para os números de destaque. */
export const moneyRound = (value: number) => brlRound.format(value || 0);
export const percent = (ratio: number) => pct.format(Number.isFinite(ratio) ? ratio : 0);

export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Aceita "1.234,56", "1234,56", "1234.56" e "1.500" (ponto como milhar).
 * Campo vazio ou inválido retorna NaN.
 */
export function parseAmount(raw: FormDataEntryValue | null): number {
  if (raw == null) return NaN;
  let s = String(raw).trim().replace(/[R$\s]/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return Math.round(Number(s) * 100) / 100;
}

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  pix: "Pix",
  debit: "Débito",
  cash: "Dinheiro",
  credit_card: "Cartão de crédito",
  boleto: "Boleto",
  transfer: "Transferência",
  other: "Outro",
};

export const INVESTMENT_TYPES: Record<InvestmentType, string> = {
  reserva: "Reserva de emergência",
  renda_fixa: "Renda fixa (CDB, LCI, LCA)",
  tesouro: "Tesouro Direto",
  acoes: "Ações",
  fii: "Fundos imobiliários",
  fundos: "Fundos de investimento",
  cripto: "Criptomoedas",
  previdencia: "Previdência",
  exterior: "Exterior",
  outros: "Outros",
};

/** Paleta pastel do Bento (texto por cima sempre escuro: --tile-ink). */
export const INVESTMENT_COLORS: Record<InvestmentType, string> = {
  reserva: "var(--sky)",
  renda_fixa: "var(--lilac)",
  tesouro: "var(--mint)",
  acoes: "var(--coral)",
  fii: "var(--sun)",
  fundos: "var(--sand)",
  cripto: "var(--lime)",
  previdencia: "var(--lilac)",
  exterior: "var(--sky)",
  outros: "var(--sand)",
};
