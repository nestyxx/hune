import { decrire, type Alerte } from "../alertes/moteur";
import { symboleAffiche } from "../noms-affiches";
import type { Message } from "./canaux";
import { carteHtml } from "./html-mail";

/** Neutralise les caractères du Markdown dans un texte inséré en gras ou en italique. */
const echapperMd = (s: string) => s.replace(/([\\*_`[\]])/g, "\\$1");
const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Nature d'une alerte déclenchée : objectif (TP) ou stop loss du portefeuille, ou alerte ordinaire. */
export const natureAlerte = (a: Pick<Alerte, "tpLot" | "slLot">): "tp" | "stop" | "alerte" => (a.tpLot ? "tp" : a.slLot ? "stop" : "alerte");

/**
 * Message envoyé quand une alerte se déclenche. `mesure` est la valeur déjà formatée (prix, % ou RSI).
 * Les objectifs et stops ont leur propre type d'événement : on peut ne recevoir que ceux-là.
 */
export function messageAlerte(a: Pick<Alerte, "actif" | "condition" | "tpLot" | "slLot">, mesure: string): Message {
  const nature = natureAlerte(a);
  const symbole = symboleAffiche(a.actif);
  const titre = nature === "tp" ? `Objectif (TP) atteint : ${symbole}` : nature === "stop" ? `Stop loss touché : ${symbole}` : `Alerte : ${symbole}`;
  const condition = decrire(a.condition);
  const texte = `${condition}\nValeur actuelle : ${mesure}\n${a.actif.nom}`;
  const court = nature === "tp" ? `Hune : TP atteint sur ${symbole} (${mesure})` : nature === "stop" ? `Hune : STOP touche sur ${symbole} (${mesure})` : `Hune : ${symbole} ${condition} (${mesure})`;
  const html = carteHtml(titre, `<p style="margin:16px 0 0;line-height:1.6"><b>${echapper(condition)}</b><br>Valeur actuelle : <b>${echapper(mesure)}</b><br><span style="color:#667389">${echapper(a.actif.nom)}</span></p>`, "Envoyé par Hune. Alerte indicative, aucune valeur de conseil.");
  const markdown = `- **${echapperMd(condition)}**\n- **Valeur actuelle** : ${echapperMd(mesure)}\n- *${echapperMd(a.actif.nom)}*`;
  const balises = nature === "tp" ? ["dart", "moneybag"] : nature === "stop" ? ["rotating_light", "octagonal_sign"] : ["bell", "chart_with_upwards_trend"];
  return { evenement: nature === "alerte" ? "alertes" : "niveaux", titre, texte, court, html, markdown, balises, priorite: nature === "stop" ? 5 : 4 };
}

/** Message de test d'un canal. */
export const messageTest = (nomCanal: string): Message => ({
  evenement: "alertes",
  titre: "Hune : message de test",
  texte: `Ce message confirme que le canal « ${nomCanal} » fonctionne.\nVous recevrez ici vos alertes et, si vous l'avez demandé, le récap quotidien.`,
  court: "Hune : message de test, ce canal fonctionne.",
  markdown: `Ce message confirme que le canal **« ${nomCanal} »** fonctionne.\n\nVous recevrez ici vos alertes et, si vous l'avez demandé, le récap quotidien.`,
  balises: ["white_check_mark"],
});
