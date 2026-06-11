import Link from "next/link";
import { Fish, ArrowLeft, ShieldAlert } from "lucide-react";
import { CASPIAN_FISH } from "@/lib/fish-data";
import FishCard from "./FishCard";

export const metadata = {
  title: "Рыбы Каспия — CaspiFish",
  description:
    "Энциклопедия промысловых рыб казахстанского сектора Каспийского моря: судак, сазан, вобла, кефаль и другие — с фактами и сезонами лова.",
};

export default function FishPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-sea-gradient">
      {/* Декоративные блобы */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-caspian-400/15 blur-3xl animate-float-slow" />
        <div className="absolute bottom-0 -right-32 h-[26rem] w-[26rem] rounded-full bg-coral-500/10 blur-3xl animate-float" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-6 py-10">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
        >
          <ArrowLeft className="h-4 w-4" />
          На главную
        </Link>

        {/* Герой */}
        <div className="mt-8 text-center animate-fade-in-up">
          <div className="glass mx-auto flex h-16 w-16 items-center justify-center rounded-3xl">
            <Fish className="h-8 w-8 text-caspian-300" />
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Рыбы <span className="text-sea-gradient">Каспия</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-white/60">
            {CASPIAN_FISH.length} промысловых видов казахстанского сектора —
            кого ловят наши рыбаки, когда у них сезон и чем каждый из них
            удивителен
          </p>
        </div>

        {/* Эко-блок про осетровых */}
        <div className="glass mt-8 flex items-start gap-4 rounded-2xl border border-coral-400/25 bg-coral-500/5 p-5 animate-fade-in-up">
          <ShieldAlert className="h-8 w-8 shrink-0 text-coral-300" />
          <div>
            <p className="font-bold text-coral-300">
              А где осётр и чёрная икра?
            </p>
            <p className="mt-1 text-sm leading-relaxed text-white/60">
              Осетровые Каспия — белуга, осётр, севрюга — находятся под угрозой
              исчезновения, и их коммерческий лов запрещён. CaspiFish — за
              легальный промысел: каждая партия на платформе проходит контроль
              лицензий и квот, а QR-паспорт подтверждает происхождение рыбы.
            </p>
          </div>
        </div>

        {/* Карточки */}
        <div className="mt-8 grid grid-cols-1 gap-6 pb-16 md:grid-cols-2">
          {CASPIAN_FISH.map((fish, i) => (
            <FishCard key={fish.species} fish={fish} index={i} />
          ))}
        </div>
      </div>
    </main>
  );
}
