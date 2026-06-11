import type { LucideIcon } from "lucide-react";

const ACCENTS = {
  caspian: "from-caspian-500/25 via-caspian-400/10",
  coral: "from-coral-500/25 via-coral-400/10",
  deep: "from-deep-300/25 via-deep-400/10",
} as const;

/**
 * Фирменный баннер-приветствие дашборда: ролевой градиент,
 * гигантская иконка-вотермарка и чипы с живыми фактами.
 */
export default function DashboardHero({
  icon: Icon,
  title,
  subtitle,
  accent,
  children,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  accent: keyof typeof ACCENTS;
  children?: React.ReactNode;
}) {
  return (
    <section className="glass relative overflow-hidden rounded-3xl p-7 animate-fade-in-up">
      <div
        className={`absolute inset-0 bg-gradient-to-br ${ACCENTS[accent]} to-transparent`}
      />
      <Icon
        className="absolute -bottom-10 -right-8 h-48 w-48 rotate-12 text-white/[0.06]"
        aria-hidden
      />
      <div className="relative">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-2 text-white/55">{subtitle}</p>
        {children && <div className="mt-5 flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}

/** Чип-факт для баннера (можно оборачивать в Link). */
export function HeroChip({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "caspian" | "coral" | "emerald" | "yellow";
}) {
  const tones = {
    neutral: "border-white/15 bg-white/10 text-white/75",
    caspian: "border-caspian-400/40 bg-caspian-400/15 text-caspian-200",
    coral: "border-coral-400/40 bg-coral-500/15 text-coral-200",
    emerald: "border-emerald-400/40 bg-emerald-400/15 text-emerald-200",
    yellow: "border-yellow-400/40 bg-yellow-400/15 text-yellow-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur transition hover:bg-white/15 ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
