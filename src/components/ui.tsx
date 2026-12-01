import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export const inputCls = "input";
export const btnPrimary = "btn btn-primary";
export const btnSoft = "btn btn-soft";
/** Botão escuro para usar sobre blocos pastel. */
export const btnTile = "btn btn-tile";
/** Botão-ícone de excluir: neutro, vermelho no hover. */
export const btnDanger = "icon-btn icon-btn-danger";
/** Botão-ícone neutro. */
export const btnMuted = "icon-btn";

/* -----------------------------------------------------------------------------
   Grade de blocos
   -------------------------------------------------------------------------- */

export type Tone =
  | "card"
  | "soft"
  | "hero"
  | "lime"
  | "coral"
  | "lilac"
  | "sky"
  | "sun"
  | "mint"
  | "sand"
  | "navy"
  | "teal"
  /** Sem cor: quem usa define fundo e texto (ex.: cor do cartão vinda do banco). */
  | "none";

export const TONE_CLS: Record<Tone, string> = {
  card: "bg-card text-ink",
  soft: "bg-soft text-ink",
  hero: "bg-hero text-hero-ink",
  lime: "bg-lime text-tile-ink",
  coral: "bg-coral text-tile-ink",
  lilac: "bg-lilac text-tile-ink",
  sky: "bg-sky text-tile-ink",
  sun: "bg-sun text-tile-ink",
  mint: "bg-mint text-tile-ink",
  sand: "bg-sand text-tile-ink",
  navy: "bg-navy text-white",
  teal: "bg-teal text-white",
  none: "",
};

/** Classe do texto secundário de acordo com o fundo do bloco. */
export function mutedFor(tone: Tone) {
  if (tone === "card" || tone === "soft") return "text-muted";
  if (tone === "hero") return "text-hero-muted";
  if (tone === "navy" || tone === "teal" || tone === "none") return "opacity-80";
  return "font-medium";
}

const SPAN = {
  1: "",
  2: "sm:col-span-2",
  3: "sm:col-span-2 lg:col-span-3",
  4: "sm:col-span-2 lg:col-span-4",
} as const;

export type Span = keyof typeof SPAN;

/** Grade de 4 colunas (2 em telas médias, 1 no celular), gap de 14px. */
export function TileGrid({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 ${className}`}>{children}</div>;
}

/** Bloco Bento: raio 26, sem sombra. Com `href`, vira um link inteiro. */
export function Tile({
  tone = "card",
  span = 1,
  rowSpan,
  href,
  className = "",
  style,
  children,
}: {
  tone?: Tone;
  span?: Span;
  rowSpan?: 2;
  href?: string;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  const cls = `min-w-0 rounded-tile p-[22px] ${TONE_CLS[tone]} ${SPAN[span]} ${rowSpan ? "lg:row-span-2" : ""} ${className}`;
  if (href) {
    return (
      <Link href={href} className={`${cls} transition-opacity hover:opacity-90`} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <section className={cls} style={style}>
      {children}
    </section>
  );
}

/** Título de bloco (Bricolage 18/700) com complemento à direita. */
export function TileHead({ title, aside, className = "" }: { title: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${className}`}>
      <h2 className="tile-title">{title}</h2>
      {aside}
    </div>
  );
}

/** Bloco padrão de estatística: ícone em cima; rótulo, número e dica embaixo. */
export function StatTile({
  tone = "card",
  icon,
  label,
  value,
  hint,
  href,
  span,
  className = "",
}: {
  tone?: Tone;
  icon?: IconName;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  span?: Span;
  className?: string;
}) {
  const muted = mutedFor(tone);
  return (
    <Tile
      tone={tone}
      href={href}
      span={span}
      className={`flex flex-col ${icon ? "justify-between gap-[22px]" : "justify-end gap-1.5"} ${className}`}
    >
      {icon && <Icon name={icon} size={26} />}
      <div className="flex flex-col gap-1">
        <span className={`text-sm font-semibold ${tone === "card" || tone === "hero" || tone === "navy" || tone === "teal" ? muted : ""}`}>
          {label}
        </span>
        <span className={`num break-words ${icon ? "text-[28px]" : "text-[26px]"}`}>{value}</span>
        {hint && <span className={`text-xs ${muted}`}>{hint}</span>}
      </div>
    </Tile>
  );
}

/* -----------------------------------------------------------------------------
   Peças menores
   -------------------------------------------------------------------------- */

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

/** Barra de progresso arredondada. Sem `color`, usa a cor pela faixa (ok / ≥80% / estourado). */
export function Progress({
  value,
  color,
  height = 8,
  track = "var(--soft)",
  className = "",
}: {
  value: number;
  color?: string;
  height?: number;
  track?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const auto = value > 1 ? "var(--neg)" : value >= 0.8 ? "var(--coral)" : "var(--pos)";
  return (
    <div className={`overflow-hidden rounded-full ${className}`} style={{ height, background: track }}>
      <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: color ?? auto }} />
    </div>
  );
}

/** Quadrado com ícone sobre a cor da categoria (texto sempre escuro). */
export function IconBox({
  icon,
  color,
  size = 40,
  iconSize,
  radius = 12,
  className = "",
}: {
  icon: IconName;
  color: string;
  size?: number;
  iconSize?: number;
  radius?: number;
  className?: string;
}) {
  return (
    <span
      className={`flex flex-none items-center justify-center text-tile-ink ${className}`}
      style={{ width: size, height: size, borderRadius: radius, background: color }}
    >
      <Icon name={icon} size={iconSize ?? Math.round(size * 0.47)} />
    </span>
  );
}

/** Marcador quadrado de 10px (legendas, faturas). */
export function Sq({ color, size = 10 }: { color: string; size?: number }) {
  return <span className="inline-block flex-none rounded-[3px]" style={{ width: size, height: size, background: color }} />;
}

/** Estado vazio: caixa `--soft` com texto 14 `--muted`. */
export function Empty({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`rounded-sub bg-soft px-4 py-3.5 text-sm text-muted ${className}`}>{children}</p>;
}

export function Legend({ items, className = "" }: { items: { label: string; color: string }[]; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted ${className}`}>
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <Sq color={i.color} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
