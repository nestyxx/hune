import { describe, expect, it } from "vitest";
import { facteursPanneaux, rapportDepuisHauteurs, rapportValide, RAPPORT_PANNEAU_DEFAUT } from "./panneaux";

describe("hauteur des panneaux d'indicateurs", () => {
  it("le défaut est nettement plus bas que l'ancien 1/3", () => {
    expect(RAPPORT_PANNEAU_DEFAUT).toBeLessThan(0.25);
  });
  it("une valeur mémorisée invalide retombe sur le défaut", () => {
    expect(rapportValide(null)).toBe(RAPPORT_PANNEAU_DEFAUT);
    expect(rapportValide("abc")).toBe(RAPPORT_PANNEAU_DEFAUT);
    expect(rapportValide("0")).toBe(RAPPORT_PANNEAU_DEFAUT);
    expect(rapportValide("5")).toBe(RAPPORT_PANNEAU_DEFAUT);
    expect(rapportValide("0.3")).toBe(0.3);
  });
  it("calcule le rapport moyen d'après les hauteurs", () => {
    expect(rapportDepuisHauteurs([800, 100])).toBeCloseTo(0.125);
    expect(rapportDepuisHauteurs([800, 100, 200])).toBeCloseTo(0.1875);
    expect(rapportDepuisHauteurs([800])).toBeNull();
    expect(rapportDepuisHauteurs([0, 50])).toBeNull();
  });
  it("répartit les facteurs", () => {
    expect(facteursPanneaux(3, 0.2)).toEqual([100, 20, 20]);
    expect(facteursPanneaux(1, 0.2)).toEqual([100]);
  });
});
