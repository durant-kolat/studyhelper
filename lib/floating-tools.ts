// Coordination minimale entre les outils flottants (calculatrice, horloge).
// Chaque outil reste INDÉPENDANT (aucun état partagé, aucun parent commun) :
// quand l'un s'ouvre, il le signale par un événement navigateur et les
// autres se replient — leurs panneaux ne se chevauchent donc jamais, quelle
// que soit la taille de l'écran.

export type ToolId = "calculator" | "clock";

const EVENT_NAME = "sh:tool-open";

export function announceToolOpen(id: ToolId) {
  window.dispatchEvent(new CustomEvent<ToolId>(EVENT_NAME, { detail: id }));
}

/** Appelle `close` quand un AUTRE outil s'ouvre. Renvoie la fonction de nettoyage. */
export function onOtherToolOpen(id: ToolId, close: () => void) {
  const handler = (event: Event) => {
    if ((event as CustomEvent<ToolId>).detail !== id) close();
  };
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

/** Signal envoyé par la page Paramètres quand le fuseau horaire change. */
export const TIMEZONE_CHANGED_EVENT = "sh:timezone-changed";

export function announceTimezoneChanged(timezone: string) {
  window.dispatchEvent(new CustomEvent<string>(TIMEZONE_CHANGED_EVENT, { detail: timezone }));
}

// ---------------------------------------------------------------------------
// Ouverture d'un outil sur demande (menu « Outils » de la navigation) et de la feuille « Outils » elle-même.
// ---------------------------------------------------------------------------
const REQUEST_EVENT = "sh:tool-request";
const SHEET_EVENT = "sh:tools-sheet";

export function requestToolOpen(id: ToolId) {
  window.dispatchEvent(new CustomEvent<ToolId>(REQUEST_EVENT, { detail: id }));
}

/** Appelle `open` quand le menu « Outils » demande l'ouverture de CET outil. Renvoie la fonction de nettoyage. */
export function onToolRequest(id: ToolId, open: () => void) {
  const handler = (event: Event) => {
    if ((event as CustomEvent<ToolId>).detail === id) open();
  };
  window.addEventListener(REQUEST_EVENT, handler);
  return () => window.removeEventListener(REQUEST_EVENT, handler);
}

export function openToolsSheet() {
  window.dispatchEvent(new Event(SHEET_EVENT));
}

export function onToolsSheetRequest(open: () => void) {
  window.addEventListener(SHEET_EVENT, open);
  return () => window.removeEventListener(SHEET_EVENT, open);
}
