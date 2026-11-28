import { envoyerHttp } from "./canaux";

/** Un modèle du catalogue d'OpenRouter. Prix en dollars par million de jetons. */
export interface ModeleIA {
  id: string;
  nom: string;
  contexte: number | null;
  entree: number | null;
  sortie: number | null;
  gratuit: boolean;
}

const nombre = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Modèles qui produisent du texte (le catalogue contient aussi des modèles d'images, de vidéo et d'audio). Ordre d'OpenRouter conservé (récents d'abord). */
export function analyserModeles(corps: string): ModeleIA[] {
  let j: { data?: unknown };
  try {
    j = JSON.parse(corps);
  } catch {
    throw new Error("Réponse illisible d'OpenRouter.");
  }
  if (!Array.isArray(j.data)) throw new Error("Catalogue de modèles introuvable dans la réponse d'OpenRouter.");
  const sortie: ModeleIA[] = [];
  for (const m of j.data as Record<string, unknown>[]) {
    if (typeof m?.id !== "string") continue;
    const sorties = (m.architecture as { output_modalities?: unknown } | undefined)?.output_modalities;
    if (Array.isArray(sorties) && !sorties.includes("text")) continue;
    const prix = (m.pricing ?? {}) as { prompt?: unknown; completion?: unknown };
    const e = nombre(prix.prompt);
    const s = nombre(prix.completion);
    sortie.push({
      id: m.id,
      nom: typeof m.name === "string" ? m.name : m.id,
      contexte: nombre(m.context_length),
      entree: e == null ? null : e * 1e6,
      sortie: s == null ? null : s * 1e6,
      gratuit: (e === 0 && s === 0) || m.id.endsWith(":free"),
    });
  }
  return sortie;
}

/** Recherche : tous les mots saisis doivent figurer dans l'identifiant ou le nom ; l'identifiant exact, puis ceux qui commencent par la saisie, passent en premier. */
export function filtrerModeles(liste: ModeleIA[], requete: string, gratuitsSeulement = false): ModeleIA[] {
  const mots = requete.toLowerCase().split(/\s+/).filter(Boolean);
  const q = requete.trim().toLowerCase();
  const retenus = liste.filter((m) => {
    if (gratuitsSeulement && !m.gratuit) return false;
    const texte = `${m.id} ${m.nom}`.toLowerCase();
    return mots.every((w) => texte.includes(w));
  });
  if (!q) return retenus;
  const rang = (m: ModeleIA) => (m.id.toLowerCase() === q ? 0 : m.id.toLowerCase().startsWith(q) ? 1 : m.nom.toLowerCase().startsWith(q) ? 2 : 3);
  return retenus.map((m, i) => ({ m, i })).sort((a, b) => rang(a.m) - rang(b.m) || a.i - b.i).map((x) => x.m);
}

/** Modèles qui ressemblent à un identifiant inconnu (même famille ou mêmes mots), pour proposer une correction. */
export function modelesProches(liste: ModeleIA[], id: string, max = 5): ModeleIA[] {
  const base = id.toLowerCase().replace(/^~/, "");
  const [auteur, ...reste] = base.split("/");
  const mots = reste.join("/").split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  return liste
    .map((m) => {
      const mi = m.id.toLowerCase();
      const score = mots.filter((w) => mi.includes(w)).length + (mi.startsWith(`${auteur}/`) ? 1 : 0);
      return { m, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.m);
}

const usd = (v: number) => (v === 0 ? "0" : v < 0.1 ? v.toFixed(3) : v.toFixed(2)).replace(".", ",");

/** « 128 k jetons · 0,15 $ / 0,60 $ par million » ou « gratuit ». */
export function detailModele(m: ModeleIA): string {
  const ctx = m.contexte != null ? `${m.contexte >= 1_000_000 ? `${(m.contexte / 1_000_000).toFixed(1).replace(".", ",")} M` : `${Math.round(m.contexte / 1000)} k`} jetons` : null;
  const prix = m.gratuit ? "gratuit" : m.entree != null && m.sortie != null ? `${usd(m.entree)} $ entrée / ${usd(m.sortie)} $ sortie par million` : null;
  return [ctx, prix].filter(Boolean).join(" · ");
}

let cache: Promise<ModeleIA[]> | null = null;

/** Catalogue public d'OpenRouter (aucune clé nécessaire), gardé en mémoire pour la session. */
export function chargerModeles(forcer = false): Promise<ModeleIA[]> {
  if (!cache || forcer) {
    cache = envoyerHttp({ methode: "GET", url: "https://openrouter.ai/api/v1/models", entetes: [["Accept", "application/json"]], delai_s: 30, taille_max: 8_000_000 }).then(analyserModeles);
    cache.catch(() => (cache = null)); // un échec ne doit pas rester en mémoire
  }
  return cache;
}
