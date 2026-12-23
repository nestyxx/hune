import type { Actif } from "./donnees/types";
import { formaterMontant, formaterPct } from "./format";
import type { Mouvement, Position } from "./portefeuille";

/**
 * Ventes saisies à la main. Les montants sont gardés tels qu'ils ont été saisis, dans la devise de la vente : un gain passé
 * ne bouge donc pas avec les taux de change. La fiche de l'actif est recopiée, pour rester lisible même s'il n'est plus suivi.
 */
export interface Vente {
  id: string;
  /** Clé de l'actif (`source:symbole`). */
  cle: string;
  actif: Actif;
  plateforme?: string;
  /** Jour de la vente (ms, minuit local). */
  date: number;
  quantite: number;
  /** Devise des montants ci-dessous (EUR, USD…). */
  devise: string;
  /** Prix unitaire de vente, hors frais. */
  prixVente: number;
  frais: number;
  /** Prix de revient unitaire ; absent s'il est inconnu (le gain l'est alors aussi). */
  prixAchat?: number;
  /** Lots d'où vient la quantité vendue, tels qu'ils étaient avant la vente : permet d'annuler. */
  lots: { lot: Position; vendu: number }[];
}

export interface ResultatVente {
  /** Ce qui a été encaissé, frais déduits. */
  encaisse: number;
  investi: number | null;
  gain: number | null;
  /** Gain rapporté à l'investissement, en %. */
  pct: number | null;
}

export function resultatVente(v: Pick<Vente, "quantite" | "prixVente" | "frais" | "prixAchat">): ResultatVente {
  const encaisse = v.quantite * v.prixVente - v.frais;
  const investi = v.prixAchat == null ? null : v.quantite * v.prixAchat;
  const gain = investi == null ? null : encaisse - investi;
  return { encaisse, investi, gain, pct: gain != null && investi ? (gain / investi) * 100 : null };
}

/** Lots vendables à la main : ceux d'un import de transactions suivent leur historique, on ne les touche pas. */
export const lotVendable = (p: Position) => !p.mouvements?.length && (p.quantite ?? 0) > 0;

/** Écart sous lequel deux quantités sont considérées égales (arrondis des nombres à virgule). */
const EPSILON = 1e-8;

/**
 * Retire `quantite` des lots désignés, en proportion de leur taille : le prix d'achat moyen de ce qui reste ne change pas.
 * Un lot vidé disparaît. Renvoie les positions restantes et la part prise dans chaque lot.
 */
export function retirerQuantite(positions: Position[], ids: string[], quantite: number): { positions: Position[]; lots: Vente["lots"] } {
  const vises = positions.filter((p) => ids.includes(p.id) && lotVendable(p));
  const total = vises.reduce((s, p) => s + p.quantite!, 0);
  if (!(quantite > 0) || total <= 0) return { positions, lots: [] };
  const tout = quantite >= total - EPSILON;
  const lots = vises.map((lot) => ({ lot, vendu: tout ? lot.quantite! : Number(((lot.quantite! * quantite) / total).toFixed(10)) }));
  const vendu = new Map(lots.map((l) => [l.lot.id, l.vendu]));
  return {
    positions: positions.flatMap((p) => {
      const q = vendu.get(p.id);
      if (q == null) return [p];
      const reste = Number((p.quantite! - q).toFixed(10));
      return reste > EPSILON ? [{ ...p, quantite: reste, montantEur: undefined }] : [];
    }),
    lots,
  };
}

/** Annulation d'une vente : la quantité revient dans ses lots, recréés s'ils avaient disparu. */
export function annulerVente(positions: Position[], vente: Vente): Position[] {
  const resultat = [...positions];
  for (const { lot, vendu } of vente.lots) {
    const i = resultat.findIndex((p) => p.id === lot.id);
    if (i >= 0) resultat[i] = { ...resultat[i], quantite: Number(((resultat[i].quantite ?? 0) + vendu).toFixed(10)) };
    else resultat.push({ ...lot, quantite: vendu });
  }
  return resultat;
}

/**
 * Repères du graphique tirés des ventes d'un actif : la vente, et l'achat des lots qu'elle a fait disparaître (date connue).
 * Un lot encore détenu (vente partielle) garde son propre repère : on ne le double pas.
 */
export function mouvementsDesVentes(ventes: Vente[], positions: Position[]): Mouvement[] {
  const detenus = new Set(positions.map((p) => p.id));
  const soldes = new Map<string, { lot: Position; quantite: number }>();
  const mouvements: Mouvement[] = ventes.map((v) => {
    for (const { lot, vendu } of v.lots) {
      if (detenus.has(lot.id) || lot.dateAchat == null || lot.pamp == null) continue;
      const s = soldes.get(lot.id) ?? { lot, quantite: 0 };
      s.quantite += vendu;
      soldes.set(lot.id, s);
    }
    const { gain, pct } = resultatVente(v);
    const montant = gain == null ? null : v.devise === "EUR" || v.devise === "USD" ? formaterMontant(Math.abs(gain), v.devise, 2) : `${Math.abs(gain).toFixed(2)} ${v.devise}`;
    const note = gain == null ? undefined : `résultat ${gain >= 0 ? "+" : "−"}${montant} (${formaterPct(pct)})`;
    return { date: v.date, sens: "vente", quantite: v.quantite, prix: v.prixVente, devise: v.devise, jour: true, plateforme: v.plateforme, note };
  });
  for (const { lot, quantite } of soldes.values()) mouvements.push({ date: lot.dateAchat!, sens: "achat", quantite, prix: lot.pamp!, jour: true, plateforme: lot.plateforme });
  return mouvements;
}

/** Total des gains connus par année puis par devise, de l'année la plus récente à la plus ancienne. */
export function gainsParAnnee(ventes: Vente[]): { annee: number; devise: string; gain: number }[] {
  const totaux = new Map<string, { annee: number; devise: string; gain: number }>();
  for (const v of ventes) {
    const { gain } = resultatVente(v);
    if (gain == null) continue;
    const annee = new Date(v.date).getFullYear();
    const t = totaux.get(`${annee}|${v.devise}`) ?? { annee, devise: v.devise, gain: 0 };
    t.gain += gain;
    totaux.set(`${annee}|${v.devise}`, t);
  }
  return [...totaux.values()].sort((a, b) => b.annee - a.annee || a.devise.localeCompare(b.devise));
}

/** Une vente lue dans un fichier (sauvegarde, synchronisation) est-elle exploitable ? */
export function venteValide(v: unknown): v is Vente {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  const actif = o.actif as Record<string, unknown> | null | undefined;
  const nombre = (x: unknown) => typeof x === "number" && Number.isFinite(x) && x >= 0;
  return (
    typeof o.id === "string" &&
    typeof o.cle === "string" &&
    typeof o.devise === "string" &&
    !!actif &&
    typeof actif.symbole === "string" &&
    typeof actif.nom === "string" &&
    (actif.source === "binance" || actif.source === "yahoo") &&
    [o.date, o.quantite, o.prixVente, o.frais].every(nombre) &&
    (o.prixAchat === undefined || nombre(o.prixAchat)) &&
    Array.isArray(o.lots) &&
    o.lots.every((l) => typeof l === "object" && l !== null && nombre(l.vendu) && typeof l.lot?.id === "string" && typeof l.lot?.cle === "string")
  );
}
