"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { Dialog } from "./dialog";
import { Icon, type IconName } from "./icon";
import { useNewTransaction } from "./new-transaction";
import { ThemeToggle } from "./theme-toggle";

export const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Painel", icon: "squares-four" },
  { href: "/lancamentos", label: "Lançamentos", icon: "receipt" },
  { href: "/despesas-fixas", label: "Despesas fixas", icon: "calendar-check" },
  { href: "/cartoes", label: "Cartões", icon: "credit-card" },
  { href: "/historico", label: "Histórico", icon: "clock-counter-clockwise" },
  { href: "/investimentos", label: "Investimentos", icon: "piggy-bank" },
  { href: "/insights", label: "Insights", icon: "lightbulb" },
  { href: "/configuracoes", label: "Configurações", icon: "gear-six" },
];

const square = "flex size-[46px] flex-none items-center justify-center rounded-[14px]";

type User = { name: string; email: string };

/** Menu lateral (desktop): só ícones, duotone. */
export function Sidebar({ user }: { user: User }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen flex-col items-center justify-between py-6 lg:flex">
      <nav className="flex flex-col items-center gap-2" aria-label="Principal">
        <Link href="/dashboard" className={`${square} mb-[18px] bg-hero text-lime`} aria-label="Gastos">
          <Icon name="wallet" size={24} weight="fill" />
        </Link>
        {NAV_ITEMS.map(({ href, label, icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`${square} transition-colors ${active ? "bg-card text-ink" : "text-muted hover:text-ink"}`}
            >
              <Icon name={icon} size={21} />
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-col items-center gap-2">
        <ThemeToggle className={`${square} bg-card text-ink`} />
        <UserMenu user={user} />
      </div>
    </aside>
  );
}

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

function UserMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={user.name}
        className="flex size-[46px] items-center justify-center rounded-full bg-lilac text-[15px] font-bold text-tile-ink"
      >
        {initial(user.name)}
      </button>
      {open && (
        <div role="menu" className="absolute bottom-0 left-full z-40 ml-3 w-60 rounded-[20px] bg-card p-2 text-ink">
          <div className="flex flex-col px-3 pt-2 pb-2.5">
            <span className="truncate text-sm font-semibold">{user.name}</span>
            <span className="truncate text-xs text-muted">{user.email}</span>
          </div>
          <form action={signOut}>
            <button
              role="menuitem"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-soft"
            >
              <Icon name="sign-out" size={18} />
              Sair
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Barra inferior (celular): pill `--hero` com 5 botões redondos. */
export function MobileNav({ user }: { user: User }) {
  const pathname = usePathname();
  const { open } = useNewTransaction();
  const [more, setMore] = useState(false);
  const main = [NAV_ITEMS[0], NAV_ITEMS[1]];
  const after = [NAV_ITEMS[3]];
  const rest = NAV_ITEMS.filter((i) => !main.includes(i) && !after.includes(i));
  const restActive = rest.some((i) => pathname.startsWith(i.href));

  const btn = (active: boolean) =>
    `flex size-12 items-center justify-center rounded-full transition-colors ${active ? "bg-hero-ink/15 text-hero-ink" : "text-hero-muted"}`;

  const link = (i: (typeof NAV_ITEMS)[number]) => (
    <Link key={i.href} href={i.href} aria-label={i.label} title={i.label} className={btn(pathname.startsWith(i.href))}>
      <Icon name={i.icon} size={22} />
    </Link>
  );

  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-[420px] items-center justify-between rounded-full bg-hero p-2 lg:hidden"
      >
        {main.map(link)}
        <button
          type="button"
          onClick={() => open()}
          aria-label="Novo lançamento"
          className="flex size-12 items-center justify-center rounded-full bg-card text-ink"
        >
          <Icon name="plus" size={22} weight="bold" />
        </button>
        {after.map(link)}
        <button type="button" onClick={() => setMore(true)} aria-label="Mais" className={btn(restActive)}>
          <Icon name="dots-three" size={24} weight="bold" />
        </button>
      </nav>

      {more && (
        <Dialog title="Mais" onClose={() => setMore(false)}>
          <Link
            href="/voz?ouvir=1"
            onClick={() => setMore(false)}
            className="flex items-center gap-3 rounded-sub bg-lime px-4 py-3.5 text-sm font-semibold text-tile-ink"
          >
            <Icon name="microphone" size={20} />
            Registrar por voz
          </Link>
          <div className="grid grid-cols-2 gap-2.5">
            {rest.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                onClick={() => setMore(false)}
                aria-current={pathname.startsWith(i.href) ? "page" : undefined}
                className="flex items-center gap-3 rounded-sub bg-soft px-4 py-3.5 text-sm font-semibold aria-[current=page]:bg-hero aria-[current=page]:text-hero-ink"
              >
                <Icon name={i.icon} size={20} />
                {i.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3 rounded-sub bg-soft p-3">
            <span className="flex size-10 flex-none items-center justify-center rounded-full bg-lilac font-bold text-tile-ink">
              {initial(user.name)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold">{user.name}</span>
              <span className="truncate text-xs text-muted">{user.email}</span>
            </div>
            <ThemeToggle className="flex size-10 flex-none items-center justify-center rounded-xl bg-card" />
            <form action={signOut}>
              <button className="flex size-10 items-center justify-center rounded-xl bg-card" aria-label="Sair" title="Sair">
                <Icon name="sign-out" size={18} />
              </button>
            </form>
          </div>
        </Dialog>
      )}
    </>
  );
}
