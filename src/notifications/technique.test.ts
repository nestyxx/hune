import { describe, expect, it } from "vitest";
import type { Bougie } from "../donnees/types";
import { construireInviteTechnique, resumeTechnique } from "./ia";
import { BOUGIES_MIN, construireScenarios, lireTechnique, regrouperNiveaux } from "./technique";

/** Bougie « propre » autour d'une clôture. */
function bougie(i: number, cloture: number, ouverture = cloture, amplitude = 1): Bougie {
  return { temps: 1_700_000_000 + i * 86400, ouverture, haut: Math.max(ouverture, cloture) + amplitude / 2, bas: Math.min(ouverture, cloture) - amplitude / 2, cloture, volume: 1000 };
}
/** Série oscillante autour d'une dérive : tendance + va-et-vient qui crée des sommets et des creux. */
function serie(n: number, derive: number, depart = 100, ampl = 6, periode = 16): Bougie[] {
  const sortie: Bougie[] = [];
  let prec = depart;
  for (let i = 0; i < n; i++) {
    const c = depart + derive * i + ampl * Math.sin((2 * Math.PI * i) / periode);
    sortie.push(bougie(i, c, prec, 1.2));
    prec = c;
  }
  return sortie;
}

describe("lecture technique", () => {
  it("refuse un historique trop court", () => {
    expect(lireTechnique(serie(BOUGIES_MIN - 1, 0.2), "1d")).toBeNull();
    expect(lireTechnique(serie(BOUGIES_MIN, 0.2), "1d")).not.toBeNull();
  });

  it("reconnaît une tendance haussière et place supports sous le prix, résistances au-dessus", () => {
    const l = lireTechnique(serie(260, 0.5), "1d")!;
    expect(l.tendance.moyen).toBe("haussière");
    expect(l.tendance.long).toBe("haussière");
    expect(l.atr!).toBeGreaterThan(0);
    for (const s of l.supports) expect(s.prix).toBeLessThan(l.prix);
    for (const r of l.resistances) expect(r.prix).toBeGreaterThan(l.prix);
    // Triés du plus proche au plus lointain.
    expect(l.supports.map((s) => s.prix)).toEqual([...l.supports.map((s) => s.prix)].sort((a, b) => b - a));
    expect(l.resistances.map((s) => s.prix)).toEqual([...l.resistances.map((s) => s.prix)].sort((a, b) => a - b));
    expect(l.plusHaut.distancePct).toBeLessThanOrEqual(0);
    expect(l.plusBas.distancePct).toBeGreaterThan(0);
  });

  it("reconnaît une tendance baissière", () => {
    const l = lireTechnique(serie(260, -0.3, 300), "1d")!;
    expect(l.tendance.moyen).toBe("baissière");
  });

  it("signale un RSI en surachat après une hausse continue", () => {
    const b = Array.from({ length: 80 }, (_, i) => bougie(i, 100 + i * 2, 100 + (i - 1) * 2));
    const l = lireTechnique(b, "1d")!;
    expect(l.rsi).toBeGreaterThanOrEqual(70);
    expect(l.signaux.some((s) => s.titre === "RSI en surachat" && s.sens === "baissier" && s.fiabilite === "observé")).toBe(true);
  });

  it("repère un avalement haussier sur la dernière bougie", () => {
    const b = serie(120, 0, 100, 4);
    const n = b.length;
    b[n - 2] = bougie(n - 2, 98, 101, 1); // baissière
    b[n - 1] = bougie(n - 1, 103, 97.5, 1); // haussière, englobante
    const l = lireTechnique(b, "1d")!;
    expect(l.signaux.some((s) => s.titre === "Avalement haussier" && s.fiabilite === "à confirmer")).toBe(true);
  });

  it("chaque scénario a une invalidation du bon côté et un ratio positif", () => {
    const l = lireTechnique(serie(260, 0.4), "1d")!;
    expect(l.scenarios.length).toBeGreaterThan(0);
    for (const s of l.scenarios) {
      const reference = s.zone ? (s.zone[0] + s.zone[1]) / 2 : l.prix;
      if (s.sens === "haussier") {
        expect(s.invalidation).toBeLessThan(s.zone ? s.zone[0] : l.prix + 1e9);
        expect(s.objectifs[0]).toBeGreaterThan(reference - 1e-9);
      } else {
        expect(s.invalidation).toBeGreaterThan(s.zone ? s.zone[1] : -1e9);
        expect(s.objectifs[0]).toBeLessThan(reference + 1e-9);
      }
      if (s.ratio != null) expect(s.ratio).toBeGreaterThan(0);
    }
  });
});

describe("niveaux et scénarios", () => {
  it("regroupe les prix proches en un seul niveau et compte les touches", () => {
    const n = regrouperNiveaux([100, 100.3, 99.8, 120, 120.2, 150], 1);
    expect(n).toHaveLength(3);
    expect(n[0].touches).toBe(3);
    expect(n[0].prix).toBeCloseTo(100.03, 1);
    expect(n[1].touches).toBe(2);
    expect(n[2]).toEqual({ prix: 150, touches: 1 });
  });

  it("calcule le gain/risque d'un rebond sur support", () => {
    // prix 105, ATR 2, support 100 (zone 100–101), résistance 115 : milieu 100,5, invalidation 98, objectif 120 → 19,5 / 2,5 = 7,8
    const sc = construireScenarios(105, 2, [{ prix: 100, touches: 3 }], [{ prix: 120, touches: 2 }], "haussière");
    const rebond = sc.find((s) => s.nom === "Rebond sur un support")!;
    expect(rebond.zone).toEqual([100, 101]);
    expect(rebond.invalidation).toBe(98);
    expect(rebond.objectifs).toEqual([120]);
    expect(rebond.ratio).toBe(7.8);
    expect(rebond.alignee).toBe(true);
    // La résistance est à plus de 6 ATR : pas de scénario de cassure ni de rejet.
    expect(sc.some((s) => s.nom.startsWith("Cassure d'une résistance"))).toBe(false);
  });

  it("ne propose rien quand le prix est loin de tout niveau", () => {
    expect(construireScenarios(105, 1, [{ prix: 80, touches: 2 }], [{ prix: 130, touches: 2 }], "neutre")).toEqual([]);
  });

  it("marque à contre-courant un scénario opposé à la tendance", () => {
    const sc = construireScenarios(105, 2, [{ prix: 100, touches: 3 }], [{ prix: 108, touches: 2 }], "baissière");
    expect(sc.find((s) => s.sens === "haussier")!.alignee).toBe(false);
    expect(sc.find((s) => s.nom === "Rejet sur une résistance")!.alignee).toBe(true);
  });
});

describe("invite de l'IA pour l'analyse technique", () => {
  it("fournit les chiffres calculés et interdit les ordres d'achat ou de vente", () => {
    const l = lireTechnique(serie(260, 0.4), "1d")!;
    const { systeme, utilisateur } = construireInviteTechnique("BTC", l);
    expect(systeme).toMatch(/jamais sous forme d'ordre/);
    expect(systeme).toMatch(/n'invente aucun niveau/);
    expect(utilisateur).toContain("Supports :");
    expect(utilisateur).toContain("Scénarios d'étude (calculés)");
    expect(resumeTechnique("BTC", l)).toContain("intervalle 1d");
  });
});
