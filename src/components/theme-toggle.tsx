"use client";

import { Icon } from "./icon";

function toggleTheme() {
  const root = document.documentElement;
  const current =
    root.getAttribute("data-theme") ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  document.cookie = `theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
}

/** Alterna claro/escuro. Os dois ícones são renderizados; o CSS mostra o certo (sem piscar). */
export function ThemeToggle({ className = "", size = 20 }: { className?: string; size?: number }) {
  return (
    <button type="button" onClick={toggleTheme} className={className} title="Alternar tema" aria-label="Alternar tema">
      <Icon name="moon" size={size} className="theme-moon" />
      <Icon name="sun" size={size} className="theme-sun" />
    </button>
  );
}
