import Link from "next/link";
import { BookOpen, CalendarClock, ClipboardCheck, ListChecks, Play, Sparkles, type LucideIcon } from "lucide-react";
import type { HomeData } from "./useHomeData";
import EmptyState from "./EmptyState";

type Item = { key: string; icon: LucideIcon; tone: string; label: string; title: string; meta?: string; progress?: number; href: string };

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** « Continuer mes activités » : dernier cours, dernier quiz, dernier examen, dernière conversation, prochaine activité — tout est réel. */
export default function ContinueLearning({ data }: { data: HomeData }) {
  const lastQuiz = data.results.find((r) => r.kind === "quiz");
  const lastExam = data.results.find((r) => r.kind !== "quiz");
  const items: Item[] = [];

  if (data.lastCourse) items.push({ key: "course", icon: BookOpen, tone: "bg-electric/10 text-electric", label: "Dernier cours", title: data.lastCourse.title, meta: data.lastCourse.subject ?? undefined, href: "/courses" });
  if (lastQuiz) items.push({ key: "quiz", icon: ListChecks, tone: "bg-forest/10 text-forest", label: "Dernier quiz", title: lastQuiz.subject, meta: `${when(lastQuiz.taken_at)} · ${lastQuiz.score_percent} %`, progress: lastQuiz.score_percent, href: "/quizzes" });
  if (lastExam) items.push({ key: "exam", icon: ClipboardCheck, tone: "bg-royal/10 text-royal", label: "Dernier examen", title: lastExam.subject, meta: `${when(lastExam.taken_at)} · ${lastExam.score_percent} %`, progress: lastExam.score_percent, href: "/exams" });
  if (data.lastConversation) items.push({ key: "conv", icon: Sparkles, tone: "bg-violet/10 text-violet", label: "Dernière conversation IA", title: data.lastConversation.title, meta: when(data.lastConversation.updated_at), href: "/assistant" });
  if (data.nextItem) items.push({ key: "next", icon: CalendarClock, tone: "bg-gold/20 text-[#B7791F]", label: "Prochaine activité", title: data.nextItem.title, meta: `${data.nextItem.start_time} · ${when(data.nextItem.item_date + "T12:00:00")}`, href: "/schedule" });

  return (
    <section aria-labelledby="continue-title" className="rounded-2xl border border-mist bg-white p-4 shadow-soft sm:p-5">
      <h2 id="continue-title" className="mb-3 font-display text-lg font-bold text-ink">Continuer mes activités</h2>
      {items.length === 0 ? (
        <EmptyState icon={Play} title="Rien à reprendre pour l'instant" text="Ajoute un cours ou passe un quiz : tu pourras reprendre ici, en un clic, là où tu t'es arrêté." href="/courses" cta="Commencer" />
      ) : (
        <ul className="space-y-2.5">
          {items.map(({ key, icon: Icon, tone, label, title, meta, progress, href }) => (
            <li key={key}>
              <div className="flex items-center gap-3 rounded-xl border border-mist/70 p-3 transition hover:border-electric/30 hover:bg-paper">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate">{label}</p>
                  <p className="truncate text-sm font-semibold text-ink">{title}</p>
                  {meta && <p className="truncate text-xs text-slate">{meta}</p>}
                  {progress !== undefined && (
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-mist2">
                      <div className={`h-1.5 origin-left animate-grow rounded-full motion-reduce:animate-none ${progress >= 70 ? "bg-forest" : progress >= 50 ? "bg-gold" : "bg-clay"}`} style={{ width: `${progress}%` }} />
                    </div>
                  )}
                </div>
                <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-electric px-3.5 py-2 text-xs font-bold text-white transition hover:bg-electric/90 active:scale-95">
                  <Play size={13} /> Reprendre
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
