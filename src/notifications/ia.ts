import { envoyerHttp, couper } from "./canaux";
import { SECRETS } from "./secrets";
import { formaterPrix } from "../format";
import type { Actualite } from "../donnees/actualites";
import type { DonneesRecap } from "./recap";
import type { LectureTechnique, VueMulti } from "./technique";

/**
 * Analyse de marché par une IA, via OpenRouter (https://openrouter.ai) : une seule clé donne accès à de nombreux modèles.
 * La clé est dans le coffre du système, l'appel part de la coque Rust. Seules des données de marché publiques sont envoyées ;
 * le portefeuille ne l'est que sur demande expresse, et alors uniquement en pourcentages et en prix unitaires (cours, prix de revient, objectif, stop), jamais en montants ni en quantités. Les titres d'actualités de quelques actifs (publics) peuvent s'y ajouter.
 */
export type TypeAnalyse = "marche" | "recap";

export const MODELES_SUGGERES = ["openrouter/auto", "anthropic/claude-sonnet-4.5", "openai/gpt-5-mini", "google/gemini-2.5-flash", "meta-llama/llama-3.3-70b-instruct:free"];

const SYSTEME = `Tu es un analyste de marché factuel et prudent. Tu écris en français clair, sans jargon inutile.
Règles : n'utilise que les données fournies (prix, variations, actualités), n'invente aucun chiffre ni aucune cause. Ne termine pas par la liste de ce qui manque : ne signale une donnée absente que si elle change vraiment la conclusion, et ne réclame jamais de volumes ni de « niveaux de prix » que tu as déjà. Quand des actualités sont fournies, dis si elles peuvent éclairer un mouvement (« pourrait », « coïncide avec »), jamais comme une certitude. Ne donne jamais de conseil personnalisé d'achat ou de vente : décris, compare, signale les risques et ce qu'il faut surveiller. Pas de titres markdown ni de tableaux : des paragraphes courts et des tirets. Termine par une phrase rappelant que ce n'est pas un conseil financier.`;

const pct = (v: number | null | undefined) => (v == null ? "n/d" : `${v >= 0 ? "+" : ""}${v.toFixed(1)} %`);

/** Résumé compact des données, envoyé à l'IA. Le portefeuille n'y figure que si `inclurePortefeuille`, en pourcentages seulement. */
export function resumeDonnees(d: DonneesRecap, inclurePortefeuille: boolean): string {
  const l: string[] = [`Date : ${d.quand.toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short" })}`];
  if (d.fearGreed) l.push(`Fear & Greed crypto : ${d.fearGreed.valeur}/100 (${d.fearGreed.libelle})`);
  if (d.capitalisation) l.push(`Capitalisation crypto totale : ${(d.capitalisation.totalMdUsd / 1000).toFixed(2)} T$ (${pct(d.capitalisation.variation24h)} sur 24 h), dominance du Bitcoin ${d.capitalisation.dominanceBtc.toFixed(1)} %`);
  if (d.marche.length) {
    l.push("Actifs suivis (variation sur 24 h ou depuis la clôture précédente) :");
    for (const a of d.marche.slice(0, 40)) l.push(`- ${a.symbole}${a.nom && a.nom !== a.symbole ? ` (${a.nom})` : ""} [${a.categorie}] : cours ${formaterPrix(a.prix)}, ${pct(a.variationPct)}`);
  }
  if (inclurePortefeuille && d.portefeuille) {
    const p = d.portefeuille;
    l.push(`Portefeuille de l'utilisateur (${p.nbLignes} lignes ; pourcentages et prix unitaires, aucun montant ni quantité) : variation ${pct(p.variationJour?.pct)}, performance latente globale ${pct(p.pnlPct)}.`);
    for (const x of p.lignes) l.push(`- ${x.symbole} [${x.categorie}] : poids ${x.poids == null ? "n/d" : `${(x.poids * 100).toFixed(1)} %`}, gain latent ${pct(x.pnlPct)}, jour ${pct(x.variationPct)}${[x.prix != null ? `cours ${formaterPrix(x.prix)}` : "", x.pamp != null ? `prix de revient ${formaterPrix(x.pamp)}` : "", x.objectif != null ? `objectif TP ${formaterPrix(x.objectif)}` : "", x.stop != null ? `stop SL ${formaterPrix(x.stop)}` : ""].filter(Boolean).map((t) => `, ${t}`).join("")}`);
  }
  if (d.actualites?.length) {
    l.push("Actualités récentes (titres publics, 7 derniers jours) :");
    for (const a of d.actualites) for (const t of a.titres) l.push(`- ${a.symbole} : ${t}`);
  }
  return l.join("\n");
}

/** Invite de l'analyse : détaillée dans l'onglet Marché, d'un paragraphe dans le récap. */
export function construireInvite(type: TypeAnalyse, d: DonneesRecap, inclurePortefeuille: boolean): { systeme: string; utilisateur: string } {
  const consigne =
    type === "marche"
      ? `Analyse l'état du marché d'après ces données, en 250 à 350 mots : 1) l'ambiance générale (crypto et, si présent, actions, indices, matières premières), 2) les mouvements notables dans la liste suivie et ce qui les relie, 3) les risques ou points d'attention, 4) ce qu'il serait utile de surveiller dans les prochains jours.${inclurePortefeuille ? " Ajoute un court paragraphe sur la diversification et la concentration du portefeuille indiqué." : ""}`
      : "Résume en 3 à 4 phrases (moins de 90 mots) ce qu'il faut retenir de ces données ce jour, sans conseil d'achat ni de vente.";
  return { systeme: SYSTEME, utilisateur: `${consigne}\n\nDonnées :\n${resumeDonnees(d, inclurePortefeuille)}` };
}

/** Texte de la réponse d'OpenRouter, ou l'erreur qu'elle contient. */
export function extraireReponseIA(corps: string): string {
  let j: { choices?: { message?: { content?: unknown }; finish_reason?: string }[]; error?: { message?: string } };
  try {
    j = JSON.parse(corps);
  } catch {
    throw new Error("Réponse illisible d'OpenRouter.");
  }
  if (j.error?.message) throw new Error(j.error.message);
  const texte = j.choices?.[0]?.message?.content;
  if (typeof texte !== "string" || !texte.trim()) {
    // Un modèle « à réflexion » peut dépenser toute sa limite à réfléchir et ne rien écrire.
    if (j.choices?.[0]?.finish_reason === "length") throw new Error("Le modèle a épuisé sa limite de réponse en réfléchissant avant d'écrire. Réessayez ou choisissez un modèle sans réflexion (Réglages › Intelligence artificielle › Parcourir).");
    throw new Error("L'IA n'a rien répondu (essayez un autre modèle).");
  }
  // Les modèles mettent parfois du Markdown malgré la consigne : l'affichage et les messages sont en texte brut.
  return texte.replace(/\*\*/g, "").replace(/^#{1,6}\s+/gm, "").trim();
}

/** Jetons en plus de la réponse attendue : les modèles à réflexion (GLM, DeepSeek R1, o-series…) y consomment leur raisonnement. Seuls les jetons réellement produits sont facturés. */
const MARGE_REFLEXION = 3000;

/** Vrai si le modèle s'est arrêté faute de jetons (réponse coupée en plein milieu). */
export function reponseTronquee(corps: string): boolean {
  try {
    return (JSON.parse(corps) as { choices?: { finish_reason?: string }[] }).choices?.[0]?.finish_reason === "length";
  } catch {
    return false;
  }
}

/** Coupe un texte resté inachevé à la dernière phrase ou ligne complète, pour ne jamais afficher un mot tronqué. */
export function sansFinCoupee(texte: string): string {
  const fin = Math.max(texte.lastIndexOf(". "), texte.lastIndexOf(".\n"), texte.lastIndexOf("\n"), /[.!?)]$/.test(texte) ? texte.length - 1 : -1);
  return fin > texte.length * 0.4 ? texte.slice(0, fin + 1).trim() : texte;
}

async function appeler(modele: string, systeme: string, utilisateur: string, limite: number): Promise<string> {
  return envoyerHttp({
    methode: "POST",
    url: "https://openrouter.ai/api/v1/chat/completions",
    entetes: [
      ["Content-Type", "application/json"],
      ["Authorization", `Bearer {{secret:${SECRETS.openrouter}}}`],
      ["HTTP-Referer", "https://github.com/nestyxx/hune"],
      ["X-Title", "Hune"],
    ],
    corps: JSON.stringify({ model: modele.trim() || "openrouter/auto", max_tokens: limite, reasoning: { effort: "low" }, temperature: 0.4, messages: [{ role: "system", content: systeme }, { role: "user", content: utilisateur }] }),
    delai_s: 120,
  });
}

/** Interroge le modèle choisi. L'URL et la clé restent côté Rust. Une réponse coupée faute de jetons est redemandée une fois avec une limite plus large, sinon coupée proprement. */
export async function interroger(modele: string, systeme: string, utilisateur: string, maxTokens = 900): Promise<string> {
  let corps = await appeler(modele, systeme, utilisateur, maxTokens + MARGE_REFLEXION);
  if (reponseTronquee(corps)) corps = await appeler(modele, systeme, utilisateur, maxTokens * 2 + MARGE_REFLEXION * 3);
  const texte = extraireReponseIA(corps);
  return couper(reponseTronquee(corps) ? sansFinCoupee(texte) : texte, 6000);
}

// ---------------------------------------------------------------- analyse technique d'un actif

const SYSTEME_TECHNIQUE = `Tu es un analyste technique rigoureux et prudent. On te donne une lecture technique CALCULÉE par programme (tendance, niveaux, signaux, scénarios d'étude). Ton rôle est de l'interpréter pour un lecteur averti, pas de la recalculer : n'invente aucun niveau ni aucun chiffre, et dis-le si une donnée manque.
Le lecteur voit déjà tous les chiffres dans le panneau : ne les recopie pas, n'en cite que quelques-uns, les plus décisifs. Écris en français, en 120 à 170 mots, en 3 à 5 tirets courts (« - »), sans titres, sans gras, sans tableaux. Dis l'essentiel : la tendance et sa solidité, le niveau qui compte le plus, le signal ou le scénario à surveiller avec son invalidation, et ce qui changerait la lecture.
Si des actualités récentes sont fournies, termine par un tiret commençant par « Contexte : » (une phrase) : dis si elles peuvent expliquer le mouvement récent. N'affirme jamais un lien de cause : écris « pourrait », « coïncide avec », et dis clairement quand aucune actualité n'explique le mouvement. N'invente aucune actualité.
Formule tout en scénarios conditionnels (« si… alors… », « tant que… »), jamais sous forme d'ordre : pas d'« achète » ni de « vends », rien sur la taille de position ni sur la situation personnelle du lecteur. Termine par une courte phrase (sans tiret) rappelant qu'il s'agit d'une lecture indicative, pas d'un conseil en investissement.`;

const nombre = (v: number | null | undefined, d = 1) => (v == null ? "n/d" : v.toFixed(d));

/** Résumé chiffré de la lecture technique, envoyé à l'IA. */
export function resumeTechnique(nom: string, l: LectureTechnique): string {
  const p = formaterPrix;
  const lignes = [
    `Actif : ${nom} · intervalle ${l.intervalle} · ${l.nbBougies} bougies · prix ${p(l.prix)}`,
    `Tendance : court terme ${l.tendance.court}, moyen terme ${l.tendance.moyen}, long terme ${l.tendance.long ?? "indéterminé (historique trop court)"}`,
    `Moyennes : SMA20 ${p(l.moyennes.sma20)}, SMA50 ${p(l.moyennes.sma50)}, SMA200 ${p(l.moyennes.sma200)}`,
    `RSI 14 : ${nombre(l.rsi, 0)} · histogramme MACD : ${nombre(l.macdHistogramme, 4)} · position dans Bollinger : ${l.bollingerPct == null ? "n/d" : `${(l.bollingerPct * 100).toFixed(0)} %`}`,
    `Volatilité (ATR 14) : ${p(l.atr)} (${nombre(l.atrPct)} % du prix) · volume récent / moyen : ${nombre(l.volumeRelatif, 2)}`,
    `Plus haut sur la période : ${p(l.plusHaut.prix)} (${nombre(l.plusHaut.distancePct)} %) · plus bas : ${p(l.plusBas.prix)} (+${nombre(l.plusBas.distancePct)} %)`,
    `Résistances : ${l.resistances.map((x) => `${p(x.prix)} (${x.touches} touche${x.touches > 1 ? "s" : ""})`).join(", ") || "aucune détectée"}`,
    `Supports : ${l.supports.map((x) => `${p(x.prix)} (${x.touches} touche${x.touches > 1 ? "s" : ""})`).join(", ") || "aucun détecté"}`,
    "Signaux :",
    ...(l.signaux.length ? l.signaux.map((s) => `- [${s.fiabilite}] ${s.titre} (${s.sens}) : ${s.detail}`) : ["- aucun signal notable"]),
    "Scénarios d'étude (calculés) :",
    ...(l.scenarios.length
      ? l.scenarios.map((s) => `- ${s.nom} (${s.sens}, ${s.alignee ? "dans le sens de la tendance moyenne" : "à contre-courant de la tendance moyenne"}) : ${s.zone ? `zone ${p(s.zone[0])}–${p(s.zone[1])}` : s.declencheur}, invalidation ${p(s.invalidation)}, objectifs ${s.objectifs.map(p).join(" puis ")}, gain/risque ${s.ratio ?? "n/d"}`)
      : ["- aucun scénario net : le prix est loin de tout niveau"]),
  ];
  return lignes.join("\n");
}

/** Titres d'actualités (publiques) ajoutés à l'invite : au plus 6, de moins de 7 jours. */
export function resumeActualites(actus: Actualite[], maintenantMs = Date.now()): string {
  const recentes = actus.filter((a) => maintenantMs - a.date * 1000 <= 7 * 24 * 3600_000).slice(0, 6);
  if (!recentes.length) return "";
  const jour = (a: Actualite) => new Date(a.date * 1000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  return `\n\nActualités récentes (titres seulement) :\n${recentes.map((a) => `- ${jour(a)} · ${a.titre}${a.editeur ? ` (${a.editeur})` : ""}`).join("\n")}`;
}

export function construireInviteTechnique(nom: string, l: LectureTechnique, multi?: VueMulti | null, actus: Actualite[] = []): { systeme: string; utilisateur: string } {
  const suite = (multi ? `\n\n${resumeMulti(multi)}\nTiens compte de la concordance entre horizons et des niveaux confluents dans ton interprétation.` : "") + resumeActualites(actus);
  return { systeme: SYSTEME_TECHNIQUE, utilisateur: `Interprète cette lecture technique.\n\n${resumeTechnique(nom, l)}${suite}` };
}

/** Résumé de la vue multi-intervalles, ajouté à l'invite quand elle a été calculée. */
export function resumeMulti(v: VueMulti): string {
  const p = formaterPrix;
  return [
    "Vue multi-intervalles :",
    `Concordance : ${v.alignement.phrase}`,
    ...v.lectures.map((l) => `- ${l.intervalle} : tendance court ${l.tendance.court}, moyen ${l.tendance.moyen}, long ${l.tendance.long ?? "n/d"} · RSI ${nombre(l.rsi, 0)} · support proche ${p(l.supports[0]?.prix)} · résistance proche ${p(l.resistances[0]?.prix)} · ${l.signaux.length} signal(aux)`),
    `Niveaux confluents (désignés par plusieurs intervalles) : ${v.niveauxConfluents.map((n) => `${p(n.prix)} (${n.type}, ${n.intervalles.join("+")})`).join(", ") || "aucun"}`,
  ].join("\n");
}
