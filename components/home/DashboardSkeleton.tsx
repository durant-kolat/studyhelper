/** Squelette de chargement de l'accueil (annoncé aux lecteurs d'écran, sans animation si l'utilisateur la réduit). */
export default function DashboardSkeleton() {
  const block = "animate-pulse rounded-2xl bg-mist motion-reduce:animate-none";
  return (
    <div className="space-y-6" role="status" aria-label="Chargement de l'accueil">
      <div className={`${block} h-52 sm:h-60`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-4">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`${block} h-32`} />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${block} h-56 lg:col-span-2`} />
        <div className={`${block} h-56`} />
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
