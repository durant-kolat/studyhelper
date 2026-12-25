import Link from "next/link";
import { ArrowRight, MessageCircle, Sparkles, Target } from "lucide-react";
import LearningIllustration from "./LearningIllustration";

/** Bannière d'accueil : salutation personnalisée (prénom réel), niveau, objectif personnel, action principale vers une fonction existante. */
export default function WelcomeBanner({ greeting, level, goal, hasCourses }: { greeting: string; level: number; goal: string | null; hasCourses: boolean }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-royal to-electric p-6 text-white shadow-lift sm:p-8 animate-fade-up motion-reduce:animate-none" aria-label="Bienvenue">
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-violet/30 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-gold/20 blur-3xl" aria-hidden />
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles size={13} className="text-gold" /> Niveau {level}
          </span>
          <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-4xl">{greeting} 👋</h2>
          <p className="mt-2 text-sm text-white/80 sm:text-base">Chaque jour est une occasion de progresser. Cours, examens, quiz et assistant IA réunis au même endroit.</p>
          {goal && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm text-white/90">
              <Target size={16} className="mt-0.5 shrink-0 text-gold" />
              <span className="line-clamp-2">{goal}</span>
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/courses" className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-ink shadow-lg shadow-black/20 transition hover:bg-gold/90 hover:shadow-xl active:scale-95">
              {hasCourses ? "Commencer à apprendre" : "Ajouter mon premier cours"} <ArrowRight size={16} />
            </Link>
            <Link href="/assistant" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/20 active:scale-95">
              <MessageCircle size={16} /> Poser une question
            </Link>
          </div>
        </div>
        <LearningIllustration className="hidden h-44 w-auto shrink-0 sm:block md:h-52" />
      </div>
    </section>
  );
}
