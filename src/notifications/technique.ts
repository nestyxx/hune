import type { Bougie, Intervalle } from "../donnees/types";
import { formaterPrix } from "../format";
import { bollinger, macd, rsi, sma, type Serie } from "../indicateurs/indicateurs";
import { detecterSommets } from "../sommets";

/**
 * Lecture technique d'un actif, CALCULÉE par programme à partir des bougies (jamais par l'IA, qui ne fait que la commenter) :
 * tendance, niveaux de support et de résistance, signaux de retournement, et « scénarios d'étude » (zone, invalidation, objectifs).
 * Ce sont des repères de lecture de graphique, pas des ordres : aucun n'est une recommandation d'achat ou de vente.
 */

export type Sens = "haussier" | "baissier";
export type Tendance = "haussière" | "baissière" | "neutre";

export interface Niveau {
  prix: number;
  /** Nombre de sommets ou de creux regroupés dans ce niveau : plus il est touché, plus il compte. */
  touches: number;
}

export interface Signal {
  sens: Sens | "neutre";
  titre: string;
  detail: string;
  /** « observé » : le fait est constaté. « à confirmer » : signal de retournement potentiel, qui peut échouer. */
  fiabilite: "observé" | "à confirmer";
}

export interface Scenario {
  sens: Sens;
  nom: string;
  /** Ce qui déclenche le scénario, en clair. */
  declencheur: string;
  /** Zone d'entrée envisagée (null pour une cassure : elle se joue sur un seuil de clôture). */
  zone: [number, number] | null;
  /** Prix dont le franchissement invalide le scénario. */
  invalidation: number;
  objectifs: number[];
  /** Gain visé ÷ risque, depuis le milieu de la zone (ou le seuil de cassure) jusqu'au premier objectif. */
  ratio: number | null;
  /** Le scénario va dans le sens de la tendance moyenne (les scénarios à contre-courant sont plus fragiles). */
  alignee: boolean;
}

export interface LectureTechnique {
  intervalle: Intervalle;
  nbBougies: number;
  prix: number;
  tendance: { court: Tendance; moyen: Tendance; long: Tendance | null };
  moyennes: { sma20: number | null; sma50: number | null; sma200: number | null };
  rsi: number | null;
  macdHistogramme: number | null;
  /** Position dans les bandes de Bollinger : 0 = bande basse, 1 = bande haute (peut sortir de [0, 1]). */
  bollingerPct: number | null;
  atr: number | null;
  atrPct: number | null;
  /** Volume moyen des 5 dernières bougies ÷ moyenne des 20 précédentes (null si pas de volume). */
  volumeRelatif: number | null;
  plusHaut: { prix: number; distancePct: number };
  plusBas: { prix: number; distancePct: number };
  supports: Niveau[];
  resistances: Niveau[];
  signaux: Signal[];
  scenarios: Scenario[];
}

const dernier = (s: Serie): number | null => (s.length ? s[s.length - 1] : null);
const moyenne = (v: number[]) => v.reduce((a, b) => a + b, 0) / (v.length || 1);

export const BOUGIES_MIN = 60;

function tendanceDe(prix: number, ma: number | null, maAvant: number | null): Tendance {
  if (ma == null || maAvant == null) return "neutre";
  if (prix > ma && ma > maAvant) return "haussière";
  if (prix < ma && ma < maAvant) return "baissière";
  return "neutre";
}

/** Regroupe des prix proches (tolérance `tol`) en niveaux ; la valeur d'un niveau est la moyenne de ses points. */
export function regrouperNiveaux(prix: number[], tol: number): Niveau[] {
  const tries = [...prix].sort((a, b) => a - b);
  const groupes: number[][] = [];
  for (const p of tries) {
    const g = groupes[groupes.length - 1];
    if (g && p - moyenne(g) <= tol) g.push(p);
    else groupes.push([p]);
  }
  return groupes.map((g) => ({ prix: moyenne(g), touches: g.length }));
}

/** Niveaux de support (sous le prix, du plus proche au plus lointain) et de résistance (au-dessus), à partir des sommets et creux. */
export function niveauxCles(bougies: Bougie[], prix: number, atr: number): { supports: Niveau[]; resistances: Niveau[] } {
  const hauts = bougies.map((b) => b.haut);
  const bas = bougies.map((b) => b.bas);
  const n = bougies.length;
  const sommets = detecterSommets(hauts, bas, 5, Math.max(0, n - 400), n - 1);
  const tol = Math.max(0.5 * atr, prix * 0.004);
  const niveaux = regrouperNiveaux(sommets.map((s) => s.prix), tol);
  const marge = 0.1 * atr;
  return {
    supports: niveaux.filter((x) => x.prix < prix - marge).sort((a, b) => b.prix - a.prix).slice(0, 3),
    resistances: niveaux.filter((x) => x.prix > prix + marge).sort((a, b) => a.prix - b.prix).slice(0, 3),
  };
}

function signauxBougies(b: Bougie[], sma20: number | null, supports: Niveau[], resistances: Niveau[], atr: number): Signal[] {
  const s: Signal[] = [];
  const n = b.length;
  if (n < 2) return s;
  const x = b[n - 1];
  const p = b[n - 2];
  const corps = Math.abs(x.cloture - x.ouverture);
  const plage = x.haut - x.bas;
  const meche = { haute: x.haut - Math.max(x.ouverture, x.cloture), basse: Math.min(x.ouverture, x.cloture) - x.bas };
  const prixRef = x.cloture;
  const procheSupport = supports.some((l) => Math.abs(prixRef - l.prix) <= atr);
  const procheResistance = resistances.some((l) => Math.abs(prixRef - l.prix) <= atr);

  if (p.cloture < p.ouverture && x.cloture > x.ouverture && x.ouverture <= p.cloture && x.cloture >= p.ouverture && corps > Math.abs(p.cloture - p.ouverture))
    s.push({ sens: "haussier", titre: "Avalement haussier", detail: "La dernière bougie haussière englobe la précédente baissière.", fiabilite: "à confirmer" });
  if (p.cloture > p.ouverture && x.cloture < x.ouverture && x.ouverture >= p.cloture && x.cloture <= p.ouverture && corps > Math.abs(p.cloture - p.ouverture))
    s.push({ sens: "baissier", titre: "Avalement baissier", detail: "La dernière bougie baissière englobe la précédente haussière.", fiabilite: "à confirmer" });
  if (plage > 0 && corps > 0 && meche.basse >= 2 * corps && meche.haute <= 0.5 * corps && sma20 != null && x.cloture < sma20)
    s.push({ sens: "haussier", titre: "Marteau", detail: "Longue mèche basse après une baisse : les vendeurs ont été repoussés.", fiabilite: "à confirmer" });
  if (plage > 0 && corps > 0 && meche.haute >= 2 * corps && meche.basse <= 0.5 * corps && sma20 != null && x.cloture > sma20)
    s.push({ sens: "baissier", titre: "Étoile filante", detail: "Longue mèche haute après une hausse : les acheteurs ont été repoussés.", fiabilite: "à confirmer" });
  if (plage > 0 && corps <= 0.1 * plage && (procheSupport || procheResistance))
    s.push({ sens: "neutre", titre: "Doji sur un niveau", detail: `Indécision à proximité d'${procheSupport ? "un support" : "une résistance"}.`, fiabilite: "à confirmer" });
  return s;
}

/** Divergence entre le prix et le RSI sur les deux derniers creux (ou sommets) récents. */
function divergences(bougies: Bougie[], rsiSerie: Serie): Signal[] {
  const n = bougies.length;
  const sommets = detecterSommets(
    bougies.map((b) => b.haut),
    bougies.map((b) => b.bas),
    5,
    Math.max(0, n - 80),
    n - 1,
  );
  const sortie: Signal[] = [];
  const creux = sommets.filter((s) => !s.haut);
  const pics = sommets.filter((s) => s.haut);
  if (creux.length >= 2) {
    const [a, b] = creux.slice(-2);
    const ra = rsiSerie[a.indice];
    const rb = rsiSerie[b.indice];
    if (b.indice >= n - 40 && ra != null && rb != null && b.prix < a.prix && rb > ra + 2)
      sortie.push({ sens: "haussier", titre: "Divergence haussière RSI", detail: `Nouveau plus bas du prix, mais le RSI remonte (${ra.toFixed(0)} → ${rb.toFixed(0)}) : la pression vendeuse s'essouffle.`, fiabilite: "à confirmer" });
  }
  if (pics.length >= 2) {
    const [a, b] = pics.slice(-2);
    const ra = rsiSerie[a.indice];
    const rb = rsiSerie[b.indice];
    if (b.indice >= n - 40 && ra != null && rb != null && b.prix > a.prix && rb < ra - 2)
      sortie.push({ sens: "baissier", titre: "Divergence baissière RSI", detail: `Nouveau plus haut du prix, mais le RSI baisse (${ra.toFixed(0)} → ${rb.toFixed(0)}) : la hausse s'essouffle.`, fiabilite: "à confirmer" });
  }
  return sortie;
}

/** Scénarios d'étude déduits des niveaux : rebond, cassure haussière, rejet, cassure baissière. */
export function construireScenarios(prix: number, atr: number, supports: Niveau[], resistances: Niveau[], moyen: Tendance): Scenario[] {
  const sc: Scenario[] = [];
  const ratio = (gain: number, risque: number) => (risque > 0 && gain > 0 ? Math.round((gain / risque) * 10) / 10 : null);
  const s1 = supports[0];
  const r1 = resistances[0];
  const au = (l: Niveau[]) => l.slice(1, 3).map((x) => x.prix);

  if (s1 && prix - s1.prix <= 6 * atr) {
    const zone: [number, number] = [s1.prix, s1.prix + 0.5 * atr];
    const inval = s1.prix - atr;
    const objectifs = resistances.length ? resistances.slice(0, 2).map((x) => x.prix) : [prix + 2 * atr];
    const milieu = (zone[0] + zone[1]) / 2;
    sc.push({ sens: "haussier", nom: "Rebond sur un support", declencheur: "Le prix revient dans la zone et s'y stabilise (bougie de rejet, RSI qui se retourne).", zone, invalidation: inval, objectifs, ratio: ratio(objectifs[0] - milieu, milieu - inval), alignee: moyen === "haussière" });
  }
  if (r1 && r1.prix - prix <= 6 * atr) {
    const seuil = r1.prix + 0.25 * atr;
    const inval = r1.prix - 0.75 * atr;
    const objectifs = resistances.length > 1 ? au(resistances) : [seuil + 2 * atr];
    sc.push({ sens: "haussier", nom: "Cassure d'une résistance", declencheur: `Une clôture au-dessus de ${formaterPrix(seuil)} (idéalement avec un volume en hausse).`, zone: null, invalidation: inval, objectifs, ratio: ratio(objectifs[0] - seuil, seuil - inval), alignee: moyen === "haussière" });
  }
  if (r1 && r1.prix - prix <= 6 * atr) {
    const zone: [number, number] = [r1.prix - 0.5 * atr, r1.prix];
    const inval = r1.prix + atr;
    const objectifs = supports.length ? supports.slice(0, 2).map((x) => x.prix) : [prix - 2 * atr];
    const milieu = (zone[0] + zone[1]) / 2;
    sc.push({ sens: "baissier", nom: "Rejet sur une résistance", declencheur: "Le prix monte dans la zone et y est repoussé (bougie de rejet, RSI qui se retourne à la baisse).", zone, invalidation: inval, objectifs, ratio: ratio(milieu - objectifs[0], inval - milieu), alignee: moyen === "baissière" });
  }
  if (s1 && prix - s1.prix <= 6 * atr) {
    const seuil = s1.prix - 0.25 * atr;
    const inval = s1.prix + 0.75 * atr;
    const objectifs = supports.length > 1 ? au(supports) : [seuil - 2 * atr];
    sc.push({ sens: "baissier", nom: "Cassure d'un support", declencheur: `Une clôture sous ${formaterPrix(seuil)} (idéalement avec un volume en hausse).`, zone: null, invalidation: inval, objectifs, ratio: ratio(seuil - objectifs[0], inval - seuil), alignee: moyen === "baissière" });
  }
  return sc;
}

/** Lecture technique complète ; null s'il y a moins de `BOUGIES_MIN` bougies (trop peu d'historique pour être fiable). */
export function lireTechnique(bougies: Bougie[], intervalle: Intervalle): LectureTechnique | null {
  const n = bougies.length;
  if (n < BOUGIES_MIN) return null;
  const cl = bougies.map((b) => b.cloture);
  const prix = cl[n - 1];
  const sma20 = sma(cl, 20);
  const sma50 = sma(cl, 50);
  const sma200 = sma(cl, 200);
  const rsiSerie = rsi(cl, 14);
  const m = macd(cl);
  const bb = bollinger(cl, 20, 2);

  // ATR 14 : moyenne des amplitudes vraies.
  const tr = bougies.slice(1).map((b, i) => Math.max(b.haut - b.bas, Math.abs(b.haut - cl[i]), Math.abs(b.bas - cl[i])));
  const atr = tr.length >= 14 ? moyenne(tr.slice(-14)) : null;
  const atrEff = atr ?? prix * 0.02;

  const { supports, resistances } = niveauxCles(bougies, prix, atrEff);
  const ancien = (s: Serie, k: number) => (n > k ? s[n - 1 - k] : null);
  const tendance = {
    court: tendanceDe(prix, dernier(sma20), ancien(sma20, 5)),
    moyen: tendanceDe(prix, dernier(sma50), ancien(sma50, 10)),
    long: dernier(sma200) != null ? tendanceDe(prix, dernier(sma200), ancien(sma200, 20)) : null,
  };

  const signaux: Signal[] = [];
  const r = dernier(rsiSerie);
  if (r != null && r >= 70) signaux.push({ sens: "baissier", titre: "RSI en surachat", detail: `RSI 14 à ${r.toFixed(0)} : le mouvement est étendu, un repli est possible (en tendance forte, le RSI peut rester élevé longtemps).`, fiabilite: "observé" });
  if (r != null && r <= 30) signaux.push({ sens: "haussier", titre: "RSI en survente", detail: `RSI 14 à ${r.toFixed(0)} : le mouvement est étendu, un rebond est possible (en tendance forte, le RSI peut rester bas longtemps).`, fiabilite: "observé" });
  const h = m.histogramme;
  for (let k = 0; k < 3 && n - 2 - k >= 0; k++) {
    const a = h[n - 1 - k];
    const b = h[n - 2 - k];
    if (a != null && b != null && b <= 0 && a > 0) {
      signaux.push({ sens: "haussier", titre: "Croisement MACD haussier", detail: `Le MACD a croisé son signal par le haut il y a ${k} bougie${k > 1 ? "s" : ""}.`, fiabilite: "observé" });
      break;
    }
    if (a != null && b != null && b >= 0 && a < 0) {
      signaux.push({ sens: "baissier", titre: "Croisement MACD baissier", detail: `Le MACD a croisé son signal par le bas il y a ${k} bougie${k > 1 ? "s" : ""}.`, fiabilite: "observé" });
      break;
    }
  }
  for (let k = 0; k < 10 && n - 2 - k >= 0; k++) {
    const a50 = sma50[n - 1 - k];
    const a200 = sma200[n - 1 - k];
    const b50 = sma50[n - 2 - k];
    const b200 = sma200[n - 2 - k];
    if (a50 == null || a200 == null || b50 == null || b200 == null) break;
    if (b50 <= b200 && a50 > a200) signaux.push({ sens: "haussier", titre: "Croisement doré (SMA 50/200)", detail: "La moyenne 50 a passé au-dessus de la moyenne 200 récemment.", fiabilite: "observé" });
    if (b50 >= b200 && a50 < a200) signaux.push({ sens: "baissier", titre: "Croisement de la mort (SMA 50/200)", detail: "La moyenne 50 est passée sous la moyenne 200 récemment.", fiabilite: "observé" });
    if ((b50 <= b200) !== (a50 <= a200)) break;
  }
  const bh = dernier(bb.haut);
  const bbas = dernier(bb.bas);
  const bollingerPct = bh != null && bbas != null && bh > bbas ? (prix - bbas) / (bh - bbas) : null;
  if (bollingerPct != null && bollingerPct > 1) signaux.push({ sens: "neutre", titre: "Clôture au-dessus de la bande de Bollinger haute", detail: "Mouvement tendu : soit accélération, soit épuisement à surveiller.", fiabilite: "observé" });
  if (bollingerPct != null && bollingerPct < 0) signaux.push({ sens: "neutre", titre: "Clôture sous la bande de Bollinger basse", detail: "Mouvement tendu : soit accélération, soit épuisement à surveiller.", fiabilite: "observé" });
  signaux.push(...divergences(bougies, rsiSerie));
  signaux.push(...signauxBougies(bougies, dernier(sma20), supports, resistances, atrEff));

  const fenetre = bougies.slice(-Math.min(n, 252));
  const hautMax = Math.max(...fenetre.map((b) => b.haut));
  const basMin = Math.min(...fenetre.map((b) => b.bas));
  const volumes = bougies.map((b) => b.volume);
  const v5 = moyenne(volumes.slice(-5));
  const v20 = moyenne(volumes.slice(-25, -5));

  return {
    intervalle,
    nbBougies: n,
    prix,
    tendance,
    moyennes: { sma20: dernier(sma20), sma50: dernier(sma50), sma200: dernier(sma200) },
    rsi: r,
    macdHistogramme: dernier(h),
    bollingerPct,
    atr,
    atrPct: atr != null ? (atr / prix) * 100 : null,
    volumeRelatif: v20 > 0 ? v5 / v20 : null,
    plusHaut: { prix: hautMax, distancePct: ((prix - hautMax) / hautMax) * 100 },
    plusBas: { prix: basMin, distancePct: ((prix - basMin) / basMin) * 100 },
    supports,
    resistances,
    signaux,
    scenarios: construireScenarios(prix, atrEff, supports, resistances, tendance.moyen),
  };
}

// ---------------------------------------------------------------- repères à tracer sur le graphique

/** Ce que l'analyse demande au graphique de dessiner (lignes de prix) : niveaux clés et, au choix, un scénario d'étude. */
export interface ReperesAnalyse {
  /** Actif concerné (`source:symbole`) : les repères ne s'affichent que sur son graphique. */
  cle: string;
  supports: number[];
  resistances: number[];
  scenario?: Pick<Scenario, "sens" | "nom" | "zone" | "invalidation" | "objectifs">;
}

export const reperesDe = (cle: string, l: LectureTechnique, scenario?: Scenario): ReperesAnalyse => ({
  cle,
  supports: l.supports.map((s) => s.prix),
  resistances: l.resistances.map((r) => r.prix),
  scenario: scenario ? { sens: scenario.sens, nom: scenario.nom, zone: scenario.zone, invalidation: scenario.invalidation, objectifs: scenario.objectifs } : undefined,
});

// ---------------------------------------------------------------- vue multi-intervalles

export const INTERVALLES_MULTI: Intervalle[] = ["1h", "4h", "1d", "1w"];

export interface NiveauConfluent {
  prix: number;
  type: "support" | "résistance";
  intervalles: Intervalle[];
}

export interface VueMulti {
  lectures: LectureTechnique[];
  alignement: { haussier: number; baissier: number; neutre: number; total: number; phrase: string };
  /** Niveaux que plusieurs intervalles désignent à moins de 0,8 % d'écart : ils comptent davantage. */
  niveauxConfluents: NiveauConfluent[];
}

/** Compare les lectures de plusieurs intervalles : concordance des tendances moyennes et niveaux communs. */
export function vueMultiIntervalles(lectures: LectureTechnique[]): VueMulti {
  const total = lectures.length;
  const compte = (t: Tendance) => lectures.filter((l) => l.tendance.moyen === t).length;
  const haussier = compte("haussière");
  const baissier = compte("baissière");
  const neutre = total - haussier - baissier;
  const phrase =
    total === 0
      ? "Aucune lecture disponible."
      : haussier === total
        ? "Tous les horizons analysés sont haussiers : la lecture est cohérente."
        : baissier === total
          ? "Tous les horizons analysés sont baissiers : la lecture est cohérente."
          : haussier > 0 && baissier > 0
            ? `Horizons partagés (${haussier} haussier${haussier > 1 ? "s" : ""}, ${baissier} baissier${baissier > 1 ? "s" : ""}) : signaux contradictoires, prudence sur les conclusions.`
            : `${haussier > baissier ? "Penchant haussier" : baissier > haussier ? "Penchant baissier" : "Pas de direction nette"} : ${haussier + baissier} horizon${haussier + baissier > 1 ? "s" : ""} sur ${total} orienté${haussier + baissier > 1 ? "s" : ""}, les autres neutres.`;

  const prix = lectures[0]?.prix ?? 0;
  const points = lectures.flatMap((l) => [...l.supports, ...l.resistances].map((n) => ({ prix: n.prix, intervalle: l.intervalle })));
  points.sort((a, b) => a.prix - b.prix);
  const groupes: (typeof points)[] = [];
  for (const p of points) {
    const g = groupes[groupes.length - 1];
    if (g && (p.prix - moyenne(g.map((x) => x.prix))) / p.prix <= 0.008) g.push(p);
    else groupes.push([p]);
  }
  const niveauxConfluents = groupes
    .map((g) => ({ prix: moyenne(g.map((x) => x.prix)), intervalles: [...new Set(g.map((x) => x.intervalle))] }))
    .filter((g) => g.intervalles.length >= 2)
    .map((g): NiveauConfluent => ({ ...g, type: g.prix < prix ? "support" : "résistance" }))
    .sort((a, b) => Math.abs(a.prix - prix) - Math.abs(b.prix - prix));

  return { lectures, alignement: { haussier, baissier, neutre, total, phrase }, niveauxConfluents };
}
