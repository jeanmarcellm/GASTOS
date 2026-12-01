import { Icon, type IconName } from "@/components/icon";
import { ThemeToggle } from "@/components/theme-toggle";

const small: { tone: string; icon: IconName; label: React.ReactNode }[] = [
  { tone: "bg-coral", icon: "arrow-up-right", label: <>Despesas<br />do mês</> },
  { tone: "bg-sky", icon: "credit-card", label: "Faturas" },
  { tone: "bg-sun", icon: "lightbulb", label: "Insights" },
  { tone: "bg-mint", icon: "piggy-bank", label: "Reserva" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 gap-3.5 p-3.5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      {/* Colagem de blocos (decorativa) */}
      <div className="hidden grid-cols-3 grid-rows-[1.4fr_1fr_1fr] gap-3.5 lg:grid" aria-hidden="true">
        <div className="col-span-2 flex flex-col justify-between rounded-panel bg-hero p-9 text-hero-ink">
          <span className="flex size-[52px] items-center justify-center rounded-2xl bg-lime text-tile-ink">
            <Icon name="wallet" size={28} weight="fill" />
          </span>
          <span className="font-display text-[clamp(64px,9vw,128px)] leading-[0.9] font-extrabold tracking-[-0.04em]">Gastos</span>
        </div>
        <div className="flex flex-col justify-between rounded-panel bg-lilac p-6 text-tile-ink">
          <Icon name="house" size={30} />
          <span className="font-display text-xl leading-tight font-bold">
            Moradia
            <br />
            34%
          </span>
        </div>
        <div className="col-span-2 flex items-end rounded-panel bg-lime p-[26px] text-tile-ink">
          <span className="max-w-[18ch] font-display text-[clamp(24px,2.6vw,34px)] leading-[1.15] font-bold">
            Entenda para onde vai o seu dinheiro.
          </span>
        </div>
        {small.map((b, i) => (
          <div key={i} className={`flex flex-col justify-between rounded-panel p-6 text-tile-ink ${b.tone}`}>
            <Icon name={b.icon} size={30} />
            <span className="font-display text-xl leading-tight font-bold">{b.label}</span>
          </div>
        ))}
      </div>

      {/* Celular: só um bloco hero pequeno no topo */}
      <div className="flex items-center gap-3.5 rounded-panel bg-hero p-6 text-hero-ink lg:hidden">
        <span className="flex size-11 items-center justify-center rounded-[14px] bg-lime text-tile-ink">
          <Icon name="wallet" size={24} weight="fill" />
        </span>
        <div className="flex flex-col">
          <span className="font-display text-[34px] leading-none font-extrabold tracking-[-0.03em]">Gastos</span>
          <span className="text-[13px] text-hero-muted">Entenda para onde vai o seu dinheiro.</span>
        </div>
      </div>

      <main className="relative flex flex-col items-center justify-center rounded-panel bg-card px-6 py-12 sm:p-12">
        <ThemeToggle className="absolute top-5 right-5 flex size-11 items-center justify-center rounded-[14px] bg-soft" />
        <div className="flex w-full max-w-[380px] flex-col gap-[18px]">{children}</div>
      </main>
    </div>
  );
}
