import { describe, expect, it } from "vitest";
import { indiceDuJour, niveauxPortefeuille, type Position } from "./portefeuille";
import { ETAT_VIDE, fusionnerEtats, normaliserEtat } from "./sync/moteur";
import { annulerVente, gainsParAnnee, lotVendable, mouvementsDesVentes, resultatVente, retirerQuantite, venteValide, type Vente } from "./ventes";

const lot = (id: string, quantite: number, pamp = 100, plus: Partial<Position> = {}): Position => ({ id, cle: "yahoo:AM.PA", quantite, pamp, ...plus });
const vente = (plus: Partial<Vente> = {}): Vente => ({ id: "v1", cle: "yahoo:AM.PA", actif: { source: "yahoo", symbole: "AM.PA", nom: "Dassault Aviation" }, date: new Date(2026, 11, 23).getTime(), quantite: 2, devise: "EUR", prixVente: 150, frais: 1, prixAchat: 100, lots: [], ...plus });

describe("résultat d'une vente", () => {
  it("déduit les frais du montant encaissé et du gain", () => {
    expect(resultatVente(vente())).toEqual({ encaisse: 299, investi: 200, gain: 99, pct: 49.5 });
  });
  it("sans prix d'achat, le gain est inconnu", () => {
    expect(resultatVente(vente({ prixAchat: undefined }))).toEqual({ encaisse: 299, investi: null, gain: null, pct: null });
  });
});

describe("retrait de la quantité vendue", () => {
  it("une vente totale supprime les lots", () => {
    const r = retirerQuantite([lot("a", 1), lot("b", 3), lot("autre", 5)], ["a", "b"], 4);
    expect(r.positions.map((p) => p.id)).toEqual(["autre"]);
    expect(r.lots.map((l) => l.vendu)).toEqual([1, 3]);
  });
  it("une vente partielle réduit chaque lot en proportion (le prix moyen ne change pas)", () => {
    const r = retirerQuantite([lot("a", 1, 100), lot("b", 3, 200)], ["a", "b"], 2);
    expect(r.positions.map((p) => p.quantite)).toEqual([0.5, 1.5]);
  });
  it("laisse les lots issus d'un import", () => {
    const importe = lot("i", 2, 100, { mouvements: [{ date: 0, sens: "achat", quantite: 2, prix: 100 }] });
    expect(lotVendable(importe)).toBe(false);
    expect(retirerQuantite([importe], ["i"], 2)).toEqual({ positions: [importe], lots: [] });
  });
  it("l'annulation rend la quantité, en recréant les lots disparus", () => {
    const depart = [lot("a", 1), lot("b", 3)];
    const partielle = retirerQuantite(depart, ["a", "b"], 2);
    expect(annulerVente(partielle.positions, vente({ lots: partielle.lots }))).toEqual(depart);
    const totale = retirerQuantite(depart, ["a", "b"], 4);
    expect(annulerVente(totale.positions, vente({ lots: totale.lots }))).toEqual(depart);
  });
});

describe("historique", () => {
  it("totalise par année et par devise, sans les gains inconnus", () => {
    const l = [vente(), vente({ id: "v2" }), vente({ id: "v3", devise: "USD" }), vente({ id: "v4", prixAchat: undefined }), vente({ id: "v5", date: new Date(2027, 0, 5).getTime() })];
    expect(gainsParAnnee(l)).toEqual([
      { annee: 2027, devise: "EUR", gain: 99 },
      { annee: 2026, devise: "EUR", gain: 198 },
      { annee: 2026, devise: "USD", gain: 99 },
    ]);
  });
  it("refuse une vente mal formée", () => {
    expect(venteValide(vente())).toBe(true);
    expect(venteValide({ ...vente(), quantite: "2" })).toBe(false);
    expect(venteValide({ ...vente(), actif: null })).toBe(false);
  });
});

describe("synchronisation des ventes", () => {
  it("un fichier écrit par une ancienne version (sans ventes) n'en supprime aucune", () => {
    const avec = { ...ETAT_VIDE, ventes: [vente()] };
    expect(fusionnerEtats(avec, avec, normaliserEtat({}), "distant").ventes).toEqual([vente()]);
  });
  it("une vente annulée sur un autre appareil disparaît ici aussi", () => {
    const avec = { ...ETAT_VIDE, ventes: [vente()] };
    expect(fusionnerEtats(avec, avec, { ...ETAT_VIDE, ventes: [] }, "distant").ventes).toEqual([]);
  });
});

describe("repères du graphique", () => {
  const achete = new Date(2026, 10, 2).getTime();
  const vendue = vente({ plateforme: "CTO", lots: [{ lot: lot("a", 2, 100, { dateAchat: achete }), vendu: 2 }] });

  it("une vente totale garde le repère d'achat et ajoute celui de la vente, avec son résultat", () => {
    const m = niveauxPortefeuille([], mouvementsDesVentes([vendue], []))!.mouvements;
    expect(m.map((x) => [x.sens, x.prix, x.date])).toEqual([["achat", 100, achete], ["vente", 150, vendue.date]]);
    expect(m[1].note).toContain("résultat +99,00");
    expect(m[1].note).toContain("49,50");
  });
  it("un lot encore détenu n'a pas de second repère d'achat", () => {
    expect(mouvementsDesVentes([vendue], [lot("a", 1)]).map((x) => x.sens)).toEqual(["vente"]);
  });
  it("un lot vendu en deux fois n'a qu'un repère d'achat", () => {
    const m = mouvementsDesVentes([vendue, { ...vendue, id: "v2" }], []);
    expect(m.filter((x) => x.sens === "achat").map((x) => x.quantite)).toEqual([4]);
  });
  it("place une date sur sa bougie, ou sur celle qui la contient", () => {
    expect(indiceDuJour([1, 2, 2, 3], 2)).toBe(1);
    expect(indiceDuJour([1, 8, 15], 17)).toBe(2);
    expect(indiceDuJour([1, 8, 15], 10)).toBe(1);
    expect(indiceDuJour([8, 15], 3)).toBe(-1);
  });
});
