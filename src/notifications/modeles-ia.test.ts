import { describe, expect, it } from "vitest";
import { analyserModeles, detailModele, filtrerModeles, modelesProches } from "./modeles-ia";

const m = (id: string, name: string, prompt: string, completion: string, ctx = 128000, sorties: string[] = ["text"]) => ({ id, name, context_length: ctx, architecture: { output_modalities: sorties }, pricing: { prompt, completion } });
const corps = JSON.stringify({
  data: [
    m("z-ai/glm-5.3-flash", "Z.ai: GLM 5.3 Flash", "0.00000015", "0.0000006"),
    m("anthropic/claude-sonnet-4.5", "Anthropic: Claude Sonnet 4.5", "0.000003", "0.000015", 1_000_000),
    m("meta-llama/llama-3.3-70b-instruct:free", "Meta: Llama 3.3 70B (free)", "0", "0"),
    m("google/imagen-9", "Google: Imagen 9", "0.00001", "0.00001", 8000, ["image"]),
    { id: "sans/prix", name: "Sans prix" },
    { nom: "sans identifiant" },
  ],
});

describe("catalogue des modèles OpenRouter", () => {
  const liste = analyserModeles(corps);

  it("ne garde que les modèles de texte et convertit les prix en dollars par million", () => {
    expect(liste.map((x) => x.id)).toEqual(["z-ai/glm-5.3-flash", "anthropic/claude-sonnet-4.5", "meta-llama/llama-3.3-70b-instruct:free", "sans/prix"]);
    expect(liste[0]).toMatchObject({ nom: "Z.ai: GLM 5.3 Flash", contexte: 128000, gratuit: false });
    expect(liste[0].entree).toBeCloseTo(0.15, 6);
    expect(liste[0].sortie).toBeCloseTo(0.6, 6);
    expect(liste[2].gratuit).toBe(true);
    expect(liste[3]).toMatchObject({ entree: null, sortie: null, gratuit: false });
  });

  it("refuse une réponse inutilisable", () => {
    expect(() => analyserModeles("<html>")).toThrow(/illisible/);
    expect(() => analyserModeles('{"erreur":1}')).toThrow(/introuvable/);
  });

  it("recherche par mots, dans l'identifiant comme dans le nom, et classe l'exact en premier", () => {
    expect(filtrerModeles(liste, "glm flash").map((x) => x.id)).toEqual(["z-ai/glm-5.3-flash"]);
    expect(filtrerModeles(liste, "CLAUDE").map((x) => x.id)).toEqual(["anthropic/claude-sonnet-4.5"]);
    expect(filtrerModeles(liste, "").length).toBe(4);
    expect(filtrerModeles(liste, "", true).map((x) => x.id)).toEqual(["meta-llama/llama-3.3-70b-instruct:free"]);
    expect(filtrerModeles(liste, "introuvable")).toEqual([]);
    const doubles = analyserModeles(JSON.stringify({ data: [m("a/x-pro-max", "A: Pro", "1", "1"), m("a/x", "A: X", "1", "1")] }));
    expect(filtrerModeles(doubles, "a/x")[0].id).toBe("a/x");
  });

  it("propose des identifiants proches quand le modèle est inconnu", () => {
    const proches = modelesProches(liste, "z-ai/glm-5.4-flash").map((x) => x.id);
    expect(proches[0]).toBe("z-ai/glm-5.3-flash");
    expect(modelesProches(liste, "rien/du-tout")).toEqual([]);
  });

  it("décrit contexte et prix", () => {
    expect(detailModele(liste[0])).toBe("128 k jetons · 0,15 $ entrée / 0,60 $ sortie par million");
    expect(detailModele(liste[1])).toContain("1,0 M jetons");
    expect(detailModele(liste[2])).toContain("gratuit");
  });
});
