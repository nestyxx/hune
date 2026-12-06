import type { IChartApi, ISeriesApi, ISeriesPrimitive, Logical, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";
import type { CanvasRenderingTarget2D } from "fancy-canvas";
import type { Bougie } from "./donnees/types";
import { distanceSegment, dureeCourte, indiceDepuisTemps, mesurer, NIVEAUX_FIBONACCI, prixFibonacci, prolongement, type Dessin, type PointDessin } from "./dessins";
import { detecterSommets, fenetreSommets } from "./sommets";

/** Couleurs des niveaux de Fibonacci (0 → 1). */
const COULEURS_FIBO = ["#8a93a3", "#e08a00", "#26a69a", "#2f81f7", "#8e6bff", "#d3569a", "#8a93a3"];
const TOLERANCE_PX = 6;

export interface Sources {
  /** Instants des bougies actuellement chargées (triés). */
  temps: () => number[];
  /** Durée d'une bougie en secondes. */
  pas: () => number;
  /** Bougies chargées (pour les valeurs aux sommets et aux creux). */
  bougies: () => Bougie[];
  couleurs: () => { trait: string; texte: string; fond: string; hausse: string; baisse: string };
  formater: (prix: number) => string;
}

/** Icône d'une ligne horizontale du graphique (alerte, portefeuille, analyse). */
export type IconeLigne = "achat" | "vente" | "pamp" | "tp" | "sl" | "alerte" | "alerte-ok" | "support" | "resistance" | "zone" | "invalidation" | "objectif";

/** Pictogrammes sur une grille de 24 × 24, tracés au trait (même esprit que les icônes de l'interface). */
export const GLYPHES: Record<IconeLigne, string> = {
  achat: "M12 19V5 M5 12l7-7 7 7",
  vente: "M12 5v14 M5 12l7 7 7-7",
  pamp: "M5 9h14 M5 15h14",
  tp: "M5 21V4 M5 4h13l-3 4 3 4H5",
  sl: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  alerte: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 21h4",
  "alerte-ok": "M5 12l5 5L20 7",
  support: "M4 20h16 M12 16V5 M7 10l5-5 5 5",
  resistance: "M4 4h16 M12 8v11 M7 14l5 5 5-5",
  zone: "M4 8h16 M4 16h16",
  invalidation: "M6 6l12 12 M18 6L6 18",
  objectif: "M12 3a9 9 0 1 0 0.01 0z M12 8a4 4 0 1 0 0.01 0z",
};

/** Ligne de prix du graphique représentée par une pastille : sa couleur, son icône et le texte de l'info-bulle. */
export interface RepereLigne {
  /** Ligne de la bibliothèque : son prix est relu à chaque rendu, la pastille suit donc un glissement. */
  ligne: { options(): { price: number } };
  couleur: string;
  icone: IconeLigne;
  titre: string;
  detail?: string;
}

/** Pastille posée au dernier rendu : sert à retrouver celle qui est sous la souris. Plusieurs lignes très proches se regroupent en une pastille. */
export interface PastilleLigne {
  x: number;
  y: number;
  prix: number;
  repere: RepereLigne;
  /** Toutes les lignes de la pastille (la première, `repere`, donne l'icône et la couleur). */
  groupe: { repere: RepereLigne; prix: number }[];
}

/** Achat ou vente posé sur une bougie : pastille sans texte, dont l'info-bulle détaille les transactions. */
export interface RepereBougie {
  temps: number;
  achat: boolean;
  couleur: string;
  titre: string;
  detail: string;
}

export interface PastilleBougie {
  x: number;
  y: number;
  repere: RepereBougie;
}

const RAYON_PASTILLE = 9;

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Calque de tracés attaché à la série principale : dessine les tracés de l'utilisateur sur le canevas du graphique
 * et retrouve celui qui se trouve sous la souris. Les points sont convertis (instant, prix) → pixels à chaque rendu,
 * donc zoom, défilement, échelle logarithmique et chargement d'historique sont suivis sans rien recalculer.
 */
export class CalqueDessins implements ISeriesPrimitive<Time> {
  dessins: Dessin[] = [];
  /** Tracé en cours de création (second point suivant la souris). */
  brouillon: Dessin | null = null;
  /** Mesure en cours ou figée (règle, Maj + glisser) : jamais enregistrée, effacée au clic suivant. */
  mesure: { a: PointDessin; b: PointDessin } | null = null;
  /** Lignes de prix représentées par une pastille-icône au bord droit (leur texte n'est affiché qu'au survol). */
  reperes: RepereLigne[] = [];
  private pastilles: PastilleLigne[] = [];
  /** Achats et ventes du portefeuille, posés sur les bougies. */
  reperesBougies: RepereBougie[] = [];
  private pastillesBougies: PastilleBougie[] = [];
  /** Tracé survolé (gomme) : mis en évidence. */
  survol: string | null = null;
  /** Affiche la valeur des plus hauts et plus bas dominants (à la ProRealTime). */
  sommets = false;
  private cacheBarres: { cle: string; hauts: number[]; bas: number[] } = { cle: "", hauts: [], bas: [] };
  private chart: IChartApi | null = null;
  private serie: ISeriesApi<SeriesType> | null = null;
  private demander: (() => void) | null = null;

  constructor(private src: Sources) {}

  attached(p: SeriesAttachedParameter<Time>) {
    this.chart = p.chart as IChartApi;
    this.serie = p.series;
    this.demander = p.requestUpdate;
  }

  detached() {
    this.chart = this.serie = this.demander = null;
  }

  /** Demande un nouveau rendu. */
  actualiser() {
    this.demander?.();
  }

  paneViews() {
    return [{ zOrder: () => "top" as const, renderer: () => ({ draw: (cible: CanvasRenderingTarget2D) => this.dessiner(cible) }) }];
  }

  private x(temps: number): number | null {
    if (!this.chart) return null;
    return this.chart.timeScale().logicalToCoordinate(indiceDepuisTemps(this.src.temps(), temps, this.src.pas()) as Logical);
  }

  private y(prix: number): number | null {
    return this.serie?.priceToCoordinate(prix) ?? null;
  }

  /** Segment d'un tracé en pixels (null si une coordonnée est hors échelle). Rayon : prolongé jusqu'au bord droit/gauche. */
  private segment(d: Dessin, largeur: number): Segment | null {
    const x1 = this.x(d.a.temps);
    const y1 = this.y(d.a.prix);
    if (x1 == null || y1 == null) return null;
    if (d.type === "horizontale") return { x1: 0, y1, x2: largeur, y2: y1 };
    if (!d.b) return null;
    const x2 = this.x(d.b.temps);
    const y2 = this.y(d.b.prix);
    if (x2 == null || y2 == null) return null;
    if (d.type === "rayon") {
      const f = prolongement(x1, y1, x2, y2, largeur);
      return { x1, y1, x2: f.x, y2: f.y };
    }
    return { x1, y1, x2, y2 };
  }

  /** Tracé le plus proche du point (px, py) du graphique, s'il est assez près. */
  toucher(px: number, py: number, largeur: number): string | null {
    let meilleur: { id: string; dist: number } | null = null;
    const proposer = (id: string, dist: number) => {
      if (dist <= TOLERANCE_PX && (!meilleur || dist < meilleur.dist)) meilleur = { id, dist };
    };
    for (const d of this.dessins) {
      if (d.type === "fibonacci" && d.b) {
        const x1 = this.x(d.a.temps);
        const x2 = this.x(d.b.temps);
        if (x1 == null || x2 == null) continue;
        for (const n of NIVEAUX_FIBONACCI) {
          const y = this.y(prixFibonacci(d.a, d.b, n));
          if (y != null) proposer(d.id, distanceSegment(px, py, Math.min(x1, x2), y, largeur, y));
        }
        continue;
      }
      const s = this.segment(d, largeur);
      if (s) proposer(d.id, distanceSegment(px, py, s.x1, s.y1, s.x2, s.y2));
    }
    return (meilleur as { id: string } | null)?.id ?? null;
  }

  /** Tracé sous (px, py) et partie saisie : une extrémité (« a », « b ») à moins de 9 px, sinon le corps du tracé. */
  partie(px: number, py: number, largeur: number): { id: string; partie: "a" | "b" | "corps" } | null {
    const id = this.toucher(px, py, largeur);
    const d = id ? this.dessins.find((x) => x.id === id) : null;
    if (!id || !d) return null;
    const pres = (t: number, p: number) => {
      const x = this.x(t);
      const y = this.y(p);
      return x != null && y != null && Math.hypot(px - x, py - y) <= 9;
    };
    if (d.type !== "horizontale") {
      if (pres(d.a.temps, d.a.prix)) return { id, partie: "a" };
      if (d.b && pres(d.b.temps, d.b.prix)) return { id, partie: "b" };
    }
    return { id, partie: "corps" };
  }

  private dessiner(cible: CanvasRenderingTarget2D) {
    cible.useMediaCoordinateSpace(({ context: c, mediaSize }) => {
      const coul = this.src.couleurs();
      const largeur = mediaSize.width;
      c.save();
      c.font = "11px Figtree, system-ui, sans-serif";
      c.textBaseline = "middle";
      const liste = this.brouillon ? [...this.dessins, this.brouillon] : this.dessins;
      for (const d of liste) {
        const enCours = d === this.brouillon;
        const accentue = d.id === this.survol;
        c.globalAlpha = enCours ? 0.75 : 1;
        c.lineWidth = accentue ? 3 : 1.5;
        c.strokeStyle = coul.trait;
        c.fillStyle = coul.trait;
        c.setLineDash(enCours ? [4, 4] : []);
        if (d.type === "fibonacci") this.dessinerFibonacci(c, d, largeur, coul);
        else this.dessinerLigne(c, d, largeur, coul);
      }
      c.restore();
      this.dessinerSommets(c, largeur, coul);
      this.dessinerMesure(c, largeur, mediaSize.height, coul);
      this.dessinerPastilles(c, largeur, mediaSize.height, coul);
      this.dessinerReperesBougies(c, largeur, mediaSize.height, coul);
    });
  }

  /**
   * Prix écrits au-dessus des plus hauts et sous les plus bas dominants. La fenêtre de dominance s'adapte à l'écart entre
   * bougies : en dézoomant, il y a moins d'étiquettes, mais elles restent lisibles. Un halo de la couleur du fond garde le texte net.
   */
  private dessinerSommets(c: CanvasRenderingContext2D, largeur: number, coul: { texte: string; fond: string }) {
    if (!this.sommets || !this.chart || !this.serie) return;
    const barres = this.src.bougies();
    const plage = this.chart.timeScale().getVisibleLogicalRange();
    if (!barres.length || !plage) return;
    const cle = `${barres.length}:${barres[0].temps}:${barres[barres.length - 1].temps}:${barres[barres.length - 1].haut}:${barres[barres.length - 1].bas}`;
    if (this.cacheBarres.cle !== cle) this.cacheBarres = { cle, hauts: barres.map((b) => b.haut), bas: barres.map((b) => b.bas) };
    const x0 = this.chart.timeScale().logicalToCoordinate(0 as Logical);
    const x1 = this.chart.timeScale().logicalToCoordinate(1 as Logical);
    const f = fenetreSommets(x0 != null && x1 != null ? Math.abs(x1 - x0) : 0);
    c.save();
    c.font = "11px Figtree, system-ui, sans-serif";
    c.textAlign = "center";
    c.lineJoin = "round";
    c.lineWidth = 3;
    c.strokeStyle = coul.fond;
    c.fillStyle = coul.texte;
    let dernierHaut = -Infinity;
    let dernierBas = -Infinity;
    for (const s of detecterSommets(this.cacheBarres.hauts, this.cacheBarres.bas, f, plage.from - 1, plage.to + 1)) {
      const x = this.chart.timeScale().logicalToCoordinate(s.indice as Logical);
      const y = this.serie.priceToCoordinate(s.prix);
      if (x == null || y == null || x < 0 || x > largeur) continue;
      const texte = this.src.formater(s.prix);
      const l = c.measureText(texte).width + 6;
      if (s.haut ? x - dernierHaut < l : x - dernierBas < l) continue; // évite le chevauchement avec l'étiquette précédente du même côté
      if (s.haut) dernierHaut = x;
      else dernierBas = x;
      c.textBaseline = s.haut ? "bottom" : "top";
      const yTexte = s.haut ? y - 4 : y + 4;
      c.strokeText(texte, x, yTexte);
      c.fillText(texte, x, yTexte);
    }
    c.restore();
  }

  /** Pastille sous le point (px, py) du graphique, s'il y en a une. */
  pastillePres(px: number, py: number): PastilleLigne | null {
    let meilleure: PastilleLigne | null = null;
    let dist = RAYON_PASTILLE + 2;
    for (const p of this.pastilles) {
      const d = Math.hypot(px - p.x, py - p.y);
      if (d <= dist) {
        dist = d;
        meilleure = p;
      }
    }
    return meilleure;
  }

  /** Pastille d'achat ou de vente sous le point (px, py), s'il y en a une. */
  pastilleBougiePres(px: number, py: number): PastilleBougie | null {
    return this.pastillesBougies.find((p) => Math.hypot(px - p.x, py - p.y) <= RAYON_PASTILLE + 2) ?? null;
  }

  private pastille(c: CanvasRenderingContext2D, x: number, y: number, couleur: string, icone: IconeLigne, fond: string, rayon = RAYON_PASTILLE) {
    c.beginPath();
    c.arc(x, y, rayon, 0, Math.PI * 2);
    c.fillStyle = couleur;
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = fond;
    c.stroke();
    c.save();
    c.translate(x - rayon * 0.72, y - rayon * 0.72);
    c.scale((rayon * 1.44) / 24, (rayon * 1.44) / 24);
    c.lineWidth = 2.6;
    c.strokeStyle = "#ffffff";
    c.stroke(new Path2D(GLYPHES[icone]));
    c.restore();
  }

  /**
   * Une pastille ronde à la couleur de la ligne, avec son icône, au bord droit du graphique : toutes dans la même colonne.
   * Les lignes à moins de deux pastilles les unes des autres se regroupent en une seule, avec un compteur.
   */
  private dessinerPastilles(c: CanvasRenderingContext2D, largeur: number, hauteur: number, coul: { fond: string }) {
    this.pastilles = [];
    const lignes: { y: number; prix: number; repere: RepereLigne }[] = [];
    for (const r of this.reperes) {
      const prix = r.ligne.options().price;
      const y = this.y(prix);
      if (y == null || y < RAYON_PASTILLE || y > hauteur - RAYON_PASTILLE) continue;
      lignes.push({ y, prix, repere: r });
    }
    lignes.sort((a, b) => a.y - b.y);
    const x = largeur - RAYON_PASTILLE - 6;
    let courant: { y: number; prix: number; repere: RepereLigne }[] = [];
    const clore = () => {
      if (!courant.length) return;
      const y = courant.reduce((s, l) => s + l.y, 0) / courant.length;
      this.pastilles.push({ x, y, prix: courant[0].prix, repere: courant[0].repere, groupe: courant.map((l) => ({ repere: l.repere, prix: l.prix })) });
      courant = [];
    };
    for (const l of lignes) {
      if (courant.length && l.y - courant[courant.length - 1].y >= RAYON_PASTILLE * 2 + 2) clore();
      courant.push(l);
    }
    clore();
    c.save();
    c.setLineDash([]);
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const p of this.pastilles) {
      this.pastille(c, p.x, p.y, p.repere.couleur, p.repere.icone, coul.fond);
      if (p.groupe.length > 1) {
        // Compteur : petit disque sombre en haut à droite de la pastille.
        c.beginPath();
        c.arc(p.x + 7, p.y - 7, 6, 0, Math.PI * 2);
        c.fillStyle = "#1f2937";
        c.fill();
        c.lineWidth = 1.2;
        c.strokeStyle = coul.fond;
        c.stroke();
        c.fillStyle = "#ffffff";
        c.font = "700 9px Figtree, system-ui, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(p.groupe.length), p.x + 7, p.y - 6.5);
      }
    }
    c.restore();
  }

  /** Achats et ventes : une pastille sous la bougie (achat) ou au-dessus (vente), de la couleur de la famille, sans texte. */
  private dessinerReperesBougies(c: CanvasRenderingContext2D, largeur: number, hauteur: number, coul: { fond: string }) {
    this.pastillesBougies = [];
    if (!this.chart || !this.serie || !this.reperesBougies.length) return;
    const barres = this.src.bougies();
    const temps = this.src.temps();
    c.save();
    c.setLineDash([]);
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const r of this.reperesBougies) {
      const indice = indiceDepuisTemps(temps, r.temps, this.src.pas());
      const barre = barres[Math.round(indice)];
      const x = this.x(r.temps);
      const yBarre = barre ? this.y(r.achat ? barre.bas : barre.haut) : null;
      if (x == null || yBarre == null || x < 0 || x > largeur) continue;
      const y = Math.min(Math.max(yBarre + (r.achat ? 1 : -1) * (RAYON_PASTILLE + 4), RAYON_PASTILLE), hauteur - RAYON_PASTILLE);
      this.pastille(c, x, y, r.couleur, r.achat ? "achat" : "vente", coul.fond, 8);
      this.pastillesBougies.push({ x, y, repere: r });
    }
    c.restore();
  }

  /** Règle à la TradingView : rectangle teinté (vert si hausse, rouge si baisse), flèche, et bulle « écart (pourcentage) · bougies · durée ». */
  private dessinerMesure(c: CanvasRenderingContext2D, largeur: number, hauteur: number, coul: { texte: string; fond: string; hausse: string; baisse: string }) {
    const m = this.mesure;
    if (!m) return;
    const x1 = this.x(m.a.temps);
    const x2 = this.x(m.b.temps);
    const y1 = this.y(m.a.prix);
    const y2 = this.y(m.b.prix);
    if (x1 == null || x2 == null || y1 == null || y2 == null) return;
    const r = mesurer(m.a, m.b, this.src.pas());
    const couleur = r.delta >= 0 ? coul.hausse : coul.baisse;
    c.save();
    c.setLineDash([]);
    c.fillStyle = couleur;
    c.globalAlpha = 0.14;
    c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
    c.globalAlpha = 1;
    c.strokeStyle = couleur;
    c.lineWidth = 1;
    c.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
    // Flèche verticale (écart de prix) au milieu du rectangle, et horizontale (durée) à mi-hauteur.
    const xm = (x1 + x2) / 2;
    const ym = (y1 + y2) / 2;
    const fleche = (xa: number, ya: number, xb: number, yb: number) => {
      c.beginPath();
      c.moveTo(xa, ya);
      c.lineTo(xb, yb);
      const ang = Math.atan2(yb - ya, xb - xa);
      for (const d of [-0.5, 0.5]) {
        c.moveTo(xb, yb);
        c.lineTo(xb - 7 * Math.cos(ang + d), yb - 7 * Math.sin(ang + d));
      }
      c.stroke();
    };
    c.lineWidth = 1.5;
    if (Math.abs(y2 - y1) > 12) fleche(xm, y1, xm, y2);
    if (Math.abs(x2 - x1) > 12) fleche(x1, ym, x2, ym);
    // Bulle de résultat, au-dessus du point d'arrivée (sous lui si la mesure descend), gardée dans le graphique.
    const signe = r.delta >= 0 ? "+" : "−";
    const l1 = `${signe}${this.src.formater(Math.abs(r.delta))}${r.pct != null ? ` (${signe}${Math.abs(r.pct).toFixed(2).replace(".", ",")} %)` : ""}`;
    const l2 = `${Math.abs(r.barres)} bougie${Math.abs(r.barres) > 1 ? "s" : ""} · ${dureeCourte(r.secondes)}`;
    c.font = "600 12px Figtree, system-ui, sans-serif";
    const w = Math.max(c.measureText(l1).width, (c.font = "11px Figtree, system-ui, sans-serif", c.measureText(l2).width)) + 16;
    const h = 38;
    const sousLeCurseur = r.delta < 0;
    let bx = Math.min(Math.max(xm - w / 2, 4), largeur - w - 4);
    let by = sousLeCurseur ? Math.max(y1, y2) + 8 : Math.min(y1, y2) - h - 8;
    by = Math.min(Math.max(by, 4), hauteur - h - 4);
    bx = Math.round(bx);
    by = Math.round(by);
    c.fillStyle = couleur;
    c.beginPath();
    c.roundRect(bx, by, w, h, 6);
    c.fill();
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "600 12px Figtree, system-ui, sans-serif";
    c.fillText(l1, bx + w / 2, by + 12);
    c.font = "11px Figtree, system-ui, sans-serif";
    c.fillText(l2, bx + w / 2, by + 27);
    c.restore();
  }

  private etiquette(c: CanvasRenderingContext2D, texte: string, x: number, y: number, droite: boolean, coul: { texte: string; fond: string }) {
    c.setLineDash([]);
    const l = c.measureText(texte).width + 8;
    const gauche = droite ? x - l : x;
    c.fillStyle = coul.fond;
    c.globalAlpha = 0.85;
    c.fillRect(gauche, y - 8, l, 16);
    c.globalAlpha = 1;
    c.fillStyle = coul.texte;
    c.fillText(texte, gauche + 4, y);
  }

  private dessinerLigne(c: CanvasRenderingContext2D, d: Dessin, largeur: number, coul: { trait: string; texte: string; fond: string }) {
    const s = this.segment(d, largeur);
    if (!s) return;
    c.beginPath();
    c.moveTo(s.x1, s.y1);
    c.lineTo(s.x2, s.y2);
    c.stroke();
    if (d.type === "horizontale") {
      this.etiquette(c, this.src.formater(d.a.prix), largeur - 6, s.y1, true, coul);
      return;
    }
    // Points d'ancrage.
    c.setLineDash([]);
    const ancres: [number, number][] = [[s.x1, s.y1]];
    if (d.type !== "rayon") ancres.push([s.x2, s.y2]);
    for (const [x, y] of ancres) {
      c.beginPath();
      c.arc(x, y, 3.5, 0, Math.PI * 2);
      c.fillStyle = coul.fond;
      c.fill();
      c.stroke();
    }
  }

  private dessinerFibonacci(c: CanvasRenderingContext2D, d: Dessin, largeur: number, coul: { trait: string; texte: string; fond: string }) {
    if (!d.b) {
      // Premier clic : simple repère en attendant le second point.
      const x = this.x(d.a.temps);
      const y = this.y(d.a.prix);
      if (x != null && y != null) {
        c.beginPath();
        c.arc(x, y, 3.5, 0, Math.PI * 2);
        c.fill();
      }
      return;
    }
    const x1 = this.x(d.a.temps);
    const x2 = this.x(d.b.temps);
    const yA = this.y(d.a.prix);
    const yB = this.y(d.b.prix);
    if (x1 == null || x2 == null || yA == null || yB == null) return;
    const gauche = Math.min(x1, x2);
    const ys = NIVEAUX_FIBONACCI.map((n) => this.y(prixFibonacci(d.a, d.b!, n)));
    // Bandes légères entre niveaux voisins, puis les lignes et leurs étiquettes.
    for (let i = 0; i < ys.length - 1; i++) {
      if (ys[i] == null || ys[i + 1] == null) continue;
      c.globalAlpha = 0.06;
      c.fillStyle = COULEURS_FIBO[i];
      c.fillRect(gauche, Math.min(ys[i]!, ys[i + 1]!), largeur - gauche, Math.abs(ys[i + 1]! - ys[i]!));
    }
    c.globalAlpha = 1;
    c.lineWidth = Math.min(c.lineWidth, 1.5);
    NIVEAUX_FIBONACCI.forEach((n, i) => {
      const y = ys[i];
      if (y == null) return;
      c.strokeStyle = COULEURS_FIBO[i];
      c.setLineDash(i === 0 || i === NIVEAUX_FIBONACCI.length - 1 ? [] : [5, 4]);
      c.beginPath();
      c.moveTo(gauche, y);
      c.lineTo(largeur, y);
      c.stroke();
      this.etiquette(c, `${n} · ${this.src.formater(prixFibonacci(d.a, d.b!, n))}`, gauche + 4, y - 9, false, coul);
    });
    // Diagonale du mouvement mesuré.
    c.strokeStyle = coul.trait;
    c.setLineDash([2, 4]);
    c.beginPath();
    c.moveTo(x1, yA);
    c.lineTo(x2, yB);
    c.stroke();
  }
}
