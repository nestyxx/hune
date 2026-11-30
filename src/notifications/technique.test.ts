import { describe, expect, it } from "vitest";
import type { Bougie } from "../donnees/types";
import { construireInviteTechnique, resumeActualites, resumeTechnique } from "./ia";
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

import { reperesDe, vueMultiIntervalles } from "./technique";

describe("vue multi-intervalles et repères", () => {
  const haussiere = (i: "1h" | "4h" | "1d" | "1w") => ({ ...lireTechnique(serie(260, 0.5), "1d")!, intervalle: i });
  const baissiere = (i: "1h" | "4h" | "1d" | "1w") => ({ ...lireTechnique(serie(260, -0.3, 300), "1d")!, intervalle: i });

  it("conclut à la cohérence quand tous les horizons concordent", () => {
    const v = vueMultiIntervalles([haussiere("1h"), haussiere("4h"), haussiere("1d")]);
    expect(v.alignement).toMatchObject({ haussier: 3, baissier: 0, total: 3 });
    expect(v.alignement.phrase).toMatch(/Tous les horizons analysés sont haussiers/);
  });

  it("signale des horizons contradictoires", () => {
    const v = vueMultiIntervalles([haussiere("1h"), baissiere("1d")]);
    expect(v.alignement.phrase).toMatch(/Horizons partagés \(1 haussier, 1 baissier\)/);
  });

  it("repère un niveau confluent entre deux intervalles", () => {
    const base = lireTechnique(serie(260, 0.5), "1d")!;
    const a = { ...base, intervalle: "1h" as const, supports: [{ prix: 100, touches: 2 }], resistances: [{ prix: 130, touches: 1 }], prix: 110 };
    const b = { ...base, intervalle: "1d" as const, supports: [{ prix: 100.4, touches: 3 }], resistances: [{ prix: 150, touches: 1 }], prix: 110 };
    const v = vueMultiIntervalles([a, b]);
    expect(v.niveauxConfluents).toHaveLength(1);
    expect(v.niveauxConfluents[0]).toMatchObject({ type: "support", intervalles: ["1h", "1d"] });
    expect(v.niveauxConfluents[0].prix).toBeCloseTo(100.2, 1);
  });

  it("l'invite de l'IA reçoit la vue multi-intervalles quand elle existe", () => {
    const l = lireTechnique(serie(260, 0.4), "1d")!;
    const v = vueMultiIntervalles([{ ...l, intervalle: "1h" }, l]);
    expect(construireInviteTechnique("BTC", l, v).utilisateur).toContain("Vue multi-intervalles");
    expect(construireInviteTechnique("BTC", l).utilisateur).not.toContain("Vue multi-intervalles");
  });

  it("les repères reprennent niveaux et scénario choisi", () => {
    const l = lireTechnique(serie(260, 0.4), "1d")!;
    const sc = l.scenarios[0];
    const r = reperesDe("binance:BTCUSDC", l, sc);
    expect(r.cle).toBe("binance:BTCUSDC");
    expect(r.supports).toEqual(l.supports.map((s) => s.prix));
    expect(r.scenario?.invalidation).toBe(sc.invalidation);
    expect(reperesDe("x", l).scenario).toBeUndefined();
  });
});

describe("actualités dans l'invite", () => {
  const maintenant = Date.UTC(2026, 10, 30);
  const actu = (titre: string, joursAvant: number) => ({ titre, editeur: "Presse", date: (maintenant - joursAvant * 86400_000) / 1000, lien: "" });
  it("garde les titres de moins de 7 jours et ignore le reste", () => {
    const t = resumeActualites([actu("Récent", 1), actu("Ancien", 20)], maintenant);
    expect(t).toContain("Récent");
    expect(t).not.toContain("Ancien");
  });
  it("n'ajoute rien sans actualité récente", () => {
    expect(resumeActualites([], maintenant)).toBe("");
    expect(resumeActualites([actu("Ancien", 20)], maintenant)).toBe("");
  });
});
