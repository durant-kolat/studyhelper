"use client";

// Données RÉELLES de l'accueil (toutes les lectures passent par Supabase + RLS : uniquement les données de l'utilisateur connecté).
// Une requête qui échoue (ex. table d'une migration non exécutée) est ignorée : le reste de l'accueil reste utilisable.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { loadLearnerMemory } from "@/lib/conversations";
import { displayFirstName } from "@/lib/greeting";
import { todayLocalISO } from "@/lib/utils";
import { localISO, type ResultRow, type StudyRow } from "@/lib/home-stats";

export type NextItem = { item_date: string; start_time: string; title: string; is_exam: boolean };
export type HomeData = {
  firstName: string | null;
  xp: number;
  courseCount: number;
  lastCourse: { id: string; title: string; subject: string | null } | null;
  results: ResultRow[];
  study: StudyRow[];
  nextItem: NextItem | null;
  convCount: number | null;
  lastConversation: { title: string; updated_at: string } | null;
  goal: string | null;
};
export type HomeState = { loading: boolean; data: HomeData | null };

export function useHomeData(): HomeState {
  const [state, setState] = useState<HomeState>({ loading: true, data: null });

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess.session?.user.id;
      if (!uid) return;
      const monthAgo = localISO(new Date(Date.now() - 30 * 86_400_000));

      const [profile, courses, results, study, next, convs, memory] = await Promise.all([
        supabase.from("profiles").select("full_name, xp").eq("id", uid).maybeSingle(),
        supabase.from("courses").select("id, title, subject", { count: "exact" }).eq("owner_id", uid).order("created_at", { ascending: false }).limit(1),
        supabase.from("exam_results").select("subject, score_percent, taken_at, kind").eq("owner_id", uid).order("taken_at", { ascending: false }).limit(300),
        supabase.from("schedule_items").select("item_date, start_time, end_time, subject, is_exam, completed").eq("owner_id", uid).gte("item_date", monthAgo).eq("completed", true).limit(500),
        supabase.from("schedule_items").select("item_date, start_time, title, is_exam").eq("owner_id", uid).eq("completed", false).gte("item_date", todayLocalISO()).order("item_date", { ascending: true }).order("start_time", { ascending: true }).limit(1),
        supabase.from("assistant_conversations").select("title, updated_at", { count: "exact" }).eq("owner_id", uid).order("updated_at", { ascending: false }).limit(1),
        loadLearnerMemory().catch(() => null),
      ]);
      if (!alive) return;

      setState({
        loading: false,
        data: {
          firstName: displayFirstName((profile.data as { full_name?: string | null } | null)?.full_name),
          xp: Number((profile.data as { xp?: number } | null)?.xp) || 0,
          courseCount: courses.count ?? 0,
          lastCourse: ((courses.data as HomeData["lastCourse"][] | null) ?? [])[0] ?? null,
          results: (results.data as ResultRow[] | null) ?? [],
          study: (study.data as StudyRow[] | null) ?? [],
          nextItem: ((next.data as NextItem[] | null) ?? [])[0] ?? null,
          convCount: convs.error ? null : (convs.count ?? 0),
          lastConversation: convs.error ? null : (((convs.data as { title: string; updated_at: string }[] | null) ?? [])[0] ?? null),
          // L'objectif n'est repris que s'il est renseigné ET que la personnalisation est active.
          goal: memory?.personalization_enabled === false ? null : memory?.goals?.trim() || null,
        },
      });
    })().catch(() => alive && setState({ loading: false, data: null }));
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
