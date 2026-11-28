/**
 * Habillage HTML des e-mails de Hune, aux couleurs de l'interface : bandeau bleu avec le logo, titre en serif (Newsreader dans
 * l'application), texte en sans-serif (Figtree). Les clients de messagerie ne chargent pas de polices externes : on les nomme
 * en premier (utilisées si elles sont installées) et l'on retombe sur des polices proches (Georgia, Segoe UI).
 */

/** Logo de Hune pour l'e-mail (image du dépôt public ; certains clients de messagerie demandent avant de l'afficher). */
export const LOGO_URL = "https://raw.githubusercontent.com/nestyxx/hune/main/src-tauri/icons/128x128.png";

export const POLICE_TEXTE = "Figtree,'Segoe UI',-apple-system,Roboto,Arial,sans-serif";
export const POLICE_TITRE = "Newsreader,Georgia,'Times New Roman',serif";

export const echapperHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Carte arrondie : bandeau (logo + titre), contenu, pied de page facultatif. */
export function carteHtml(titre: string, contenu: string, pied = "Envoyé par Hune depuis votre ordinateur. Données différées, aucune valeur de conseil."): string {
  return (
    `<div style="font-family:${POLICE_TEXTE};color:#182132;max-width:560px;border:1px solid #dfe5ef;border-radius:12px;overflow:hidden">` +
    `<div style="background:#4f7fe0;color:#fff;padding:14px 20px"><img src="${LOGO_URL}" alt="" width="28" height="28" style="vertical-align:middle;border-radius:6px;margin-right:10px"><span style="font-family:${POLICE_TITRE};font-size:21px;font-weight:500;vertical-align:middle">${echapperHtml(titre)}</span></div>` +
    `<div style="padding:4px 20px 16px">${contenu}<p style="margin:20px 0 0;font-size:11px;color:#667389">${echapperHtml(pied)}</p></div></div>`
  );
}
