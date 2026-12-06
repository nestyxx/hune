/**
 * Hauteur des panneaux d'indicateurs (RSI, MACD, stochastique) par rapport au panneau du prix.
 * Un seul rapport, mémorisé et partagé par tous les graphiques : 0,18 signifie qu'un panneau d'indicateur
 * fait 18 % de la hauteur du panneau du prix.
 */
export const RAPPORT_PANNEAU_DEFAUT = 0.18;
const MIN = 0.06;
const MAX = 1;
const CLE = "hune.rapportPanneaux";

/** Valeur lue du stockage : tout ce qui n'est pas un nombre raisonnable retombe sur le défaut. */
export function rapportValide(v: unknown): number {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= MIN && n <= MAX ? n : RAPPORT_PANNEAU_DEFAUT;
}

export const lireRapportPanneaux = (): number => rapportValide(localStorage.getItem(CLE));
export const ecrireRapportPanneaux = (r: number) => localStorage.setItem(CLE, String(Math.min(MAX, Math.max(MIN, r))));

/** Rapport moyen d'après les hauteurs en pixels des panneaux (le premier est celui du prix) ; null s'il n'y a pas d'indicateur. */
export function rapportDepuisHauteurs(hauteurs: number[]): number | null {
  if (hauteurs.length < 2 || !(hauteurs[0] > 0)) return null;
  const autres = hauteurs.slice(1);
  return autres.reduce((s, h) => s + h, 0) / autres.length / hauteurs[0];
}

/** Parts de hauteur à donner à chaque panneau (le prix vaut 100). */
export const facteursPanneaux = (nombre: number, rapport: number): number[] => Array.from({ length: nombre }, (_, i) => (i === 0 ? 100 : Math.max(1, rapport * 100)));
