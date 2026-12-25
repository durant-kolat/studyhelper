import type { Config } from "tailwindcss";

// Système de design Study Helper (EdTech premium). Les NOMS de couleurs historiques sont conservés (ink, paper, gold, forest, slate,
// mist, mist2, clay) : toutes les pages adoptent la nouvelle identité sans être réécrites. `clay` devient le ROUGE sémantique
// (erreurs, urgence) ; les boutons d'action utilisent `electric`.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172554", // bleu nuit — titres, barre latérale
        royal: "#1E3A8A", // bleu profond
        electric: "#2563EB", // bleu électrique — actions principales, liens actifs
        violet: "#8B5CF6", // violet IA — assistant et recommandations
        paper: "#F7F8FC", // fond général
        gold: "#F5B51B", // jaune doré — énergie, niveau, mise en avant
        forest: "#16A34A", // vert réussite
        slate: "#64748B", // gris texte secondaire
        mist: "#E2E8F0", // bordures, séparateurs
        mist2: "#EEF2F9", // fonds doux, puces
        clay: "#DC2626", // rouge — erreurs, urgence (sémantique)
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(23,37,84,0.04), 0 6px 20px -8px rgba(23,37,84,0.12)",
        lift: "0 2px 4px rgba(23,37,84,0.05), 0 16px 34px -14px rgba(23,37,84,0.25)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "none" } },
        grow: { "0%": { transform: "scaleX(0)" }, "100%": { transform: "scaleX(1)" } },
        growY: { "0%": { transform: "scaleY(0)" }, "100%": { transform: "scaleY(1)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        "fade-up": "fadeUp 0.5s ease-out both",
        grow: "grow 0.9s ease-out both",
        "grow-y": "growY 0.8s cubic-bezier(.2,.8,.2,1) both",
        floaty: "floaty 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
