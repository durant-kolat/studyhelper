/** Illustration décorative (livre ouvert, toque, étincelles) : SVG intégré, aucune image à charger. */
export default function LearningIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sh-book" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id="sh-cap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F5B51B" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="178" rx="84" ry="10" fill="#0B1B4D" opacity="0.25" />
      <g className="animate-floaty motion-reduce:animate-none">
        <path d="M120 84c-22-14-52-16-82-6v78c30-10 60-8 82 6V84z" fill="url(#sh-book)" />
        <path d="M120 84c22-14 52-16 82-6v78c-30-10-60-8-82 6V84z" fill="#BFDBFE" />
        <path d="M120 84v78" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
        <g stroke="#93C5FD" strokeWidth="3" strokeLinecap="round">
          <path d="M50 100c18-5 40-4 60 5M50 116c18-5 40-4 60 5M50 132c18-5 40-4 60 5" />
          <path d="M190 100c-18-5-40-4-60 5M190 116c-18-5-40-4-60 5M190 132c-18-5-40-4-60 5" />
        </g>
        <path d="M120 22L66 46l54 24 54-24-54-24z" fill="url(#sh-cap)" />
        <path d="M88 58v18c0 8 14 16 32 16s32-8 32-16V58l-32 14-32-14z" fill="#D97706" opacity="0.9" />
        <path d="M174 46v26" stroke="#F5B51B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="174" cy="76" r="5" fill="#F5B51B" />
      </g>
      <g fill="#C4B5FD">
        <path d="M30 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        <path d="M208 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
      </g>
      <circle cx="210" cy="36" r="4" fill="#8B5CF6" opacity="0.8" />
    </svg>
  );
}
