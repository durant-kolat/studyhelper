import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight, ClipboardCheck, ListChecks, PenLine, Sparkles, type LucideIcon } from "lucide-react";

export type QuickStats = {
  courseCount: number;
  examCount: number;
  quizCount: number;
  convCount: number | null;
  todayDone: number;
  todayTotal: number;
};

type Card = { key: string; href: string; title: string; text: string; icon: LucideIcon; tone: string; badge: string; progress?: number };

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

/** Six accès rapides. L'indicateur de chaque carte est une donnée RÉELLE (ou un libellé d'invitation quand il n'y a rien à compter). */
export default function QuickAccessGrid({ stats }: { stats: QuickStats }) {
  const cards: Card[] = [
    { key: "courses", href: "/courses", title: "Mes cours", text: "Importe, lis et révise tes cours.", icon: BookOpen, tone: "bg-electric/10 text-electric", badge: stats.courseCount > 0 ? plural(stats.courseCount, "cours", "cours") : "Ajouter un cours" },
    { key: "exams", href: "/exams", title: "Examens", text: "Chronométrés, corrigés en détail.", icon: ClipboardCheck, tone: "bg-royal/10 text-royal", badge: stats.examCount > 0 ? plural(stats.examCount, "passé", "passés") : "Passer un examen" },
    { key: "quizzes", href: "/quizzes", title: "Quiz", text: "Teste-toi sur toutes tes matières.", icon: ListChecks, tone: "bg-forest/10 text-forest", badge: stats.quizCount > 0 ? plural(stats.quizCount, "réalisé", "réalisés") : "Faire un quiz" },
    { key: "assistant", href: "/assistant", title: "Assistant IA", text: "Explique, corrige, fait réviser.", icon: Sparkles, tone: "bg-violet/10 text-violet", badge: stats.convCount ? plural(stats.convCount, "conversation", "conversations") : "Poser une question" },
    {
      key: "schedule",
      href: "/schedule",
      title: "Planning",
      text: "Ton programme de révision du jour.",
      icon: CalendarDays,
      tone: "bg-gold/20 text-[#B7791F]",
      badge: stats.todayTotal > 0 ? `${stats.todayDone}/${stats.todayTotal} aujourd'hui` : "Générer mon planning",
      progress: stats.todayTotal > 0 ? Math.round((stats.todayDone / stats.todayTotal) * 100) : undefined,
    },
    { key: "practice", href: "/practice", title: "Pratique", text: "Exercices guidés, étape par étape.", icon: PenLine, tone: "bg-clay/10 text-clay", badge: "S'entraîner" },
  ];

  return (
    <section aria-labelledby="quick-title">
      <div className="mb-3 flex items-end justify-between">
        <h2 id="quick-title" className="font-display text-lg font-bold text-ink sm:text-xl">Accès rapide</h2>
        <a href="#autres" className="text-sm font-semibold text-electric hover:underline">Tout voir</a>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-4">
        {cards.map(({ key, href, title, text, icon: Icon, tone, badge, progress }, i) => (
          <Link
            key={key}
            href={href}
            style={{ animationDelay: `${i * 60}ms` }}
            className="group relative flex min-h-[8.5rem] animate-fade-up flex-col rounded-2xl border border-mist bg-white p-4 shadow-soft transition duration-200 hover:-translate-y-1 hover:border-electric/30 hover:shadow-lift focus-visible:-translate-y-1 active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none sm:p-5"
          >
            <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
              <Icon size={22} />
            </span>
            <ChevronRight size={18} className="absolute right-4 top-4 text-mist transition group-hover:translate-x-0.5 group-hover:text-electric" aria-hidden />
            <p className="mt-3 font-display text-base font-bold text-ink">{title}</p>
            <p className="mt-0.5 text-xs text-slate sm:text-sm">{text}</p>
            <div className="mt-auto pt-3">
              <span className="inline-block rounded-full bg-mist2 px-2.5 py-1 text-[11px] font-semibold text-ink">{badge}</span>
              {progress !== undefined && (
                <div className="mt-2 h-1.5 w-full rounded-full bg-mist2" role="img" aria-label={`Objectif du jour : ${progress} %`}>
                  <div className="h-1.5 origin-left animate-grow rounded-full bg-gold motion-reduce:animate-none" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
