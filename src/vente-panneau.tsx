import { useState } from "react";
import { Undo2 } from "lucide-react";
import { cleActif, type Actif } from "./donnees/types";
import { classePct, formaterMontant, formaterPct, formaterPrix } from "./format";
import { IconeActif } from "./icone-actif";
import { symboleAffiche } from "./noms-affiches";
import { convertirSaisie, dateDeJour, devisesDeSaisie, jourDeDate, type Position } from "./portefeuille";
import { gainsParAnnee, lotVendable, resultatVente, type Vente } from "./ventes";

/** Ce qu'on vend : les lots d'un actif sur une même plateforme. */
export interface GroupeVendable {
  id: string;
  actif: Actif;
  plateforme?: string;
  lots: Position[];
  quantite: number;
}

const idGroupe = (p: Position) => `${p.cle}|${p.plateforme ?? ""}`;

export function groupesVendables(positions: Position[], actifsParCle: Record<string, Actif>): GroupeVendable[] {
  const groupes = new Map<string, GroupeVendable>();
  for (const p of positions) {
    const actif = actifsParCle[p.cle];
    if (!actif || !lotVendable(p)) continue;
    const g = groupes.get(idGroupe(p)) ?? { id: idGroupe(p), actif, plateforme: p.plateforme, lots: [], quantite: 0 };
    g.lots.push(p);
    g.quantite = Number((g.quantite + p.quantite!).toFixed(10));
    groupes.set(g.id, g);
  }
  return [...groupes.values()].sort((a, b) => symboleAffiche(a.actif).localeCompare(symboleAffiche(b.actif), "fr"));
}

/** Nombre saisi (virgule acceptée), ou null s'il est vide ou invalide. */
function nombre(s: string): number | null {
  if (!s.trim()) return null;
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const texte = (n: number) => String(Number(n.toPrecision(10))).replace(".", ",");
const montant = (v: number, devise: string) => (devise === "EUR" || devise === "USD" ? formaterMontant(v, devise, 2) : `${formaterPrix(v)} ${devise}`);
const signe = (v: number, devise: string) => `${v >= 0 ? "+" : "−"}${montant(Math.abs(v), devise)}`;

/** Prix de revient moyen des lots dans la devise demandée ; `converti` signale un passage par le taux du jour. */
function prixRevient(g: GroupeVendable, devise: string, cotation: string | undefined, taux: Record<string, number>): { prix: number | null; converti: boolean } {
  let cout = 0;
  let converti = false;
  for (const lot of g.lots) {
    const saisi = lot.devisePrix === devise ? lot.pampSaisi : undefined;
    if (saisi == null && lot.pamp == null) return { prix: null, converti: false };
    if (saisi == null && devise !== cotation) converti = true;
    cout += (saisi ?? convertirSaisie(lot.pamp!, cotation, devise, taux)) * lot.quantite!;
  }
  return { prix: cout / g.quantite, converti };
}

export interface SaisieVente {
  groupe: GroupeVendable;
  quantite: number;
  devise: string;
  prixVente: number;
  frais: number;
  prixAchat?: number;
  date: number;
  retirerActif: boolean;
}

export function FormulaireVente({ groupes, initial, devises, taux, positions, surValider, surAnnuler }: { groupes: GroupeVendable[]; initial: string | null; devises: Record<string, string>; taux: Record<string, number>; positions: Position[]; surValider: (s: SaisieVente) => void; surAnnuler: () => void }) {
  const [choix, setChoix] = useState(initial ?? groupes[0]?.id ?? "");
  const groupe = groupes.find((g) => g.id === choix) ?? groupes[0];
  const cotation = groupe ? devises[cleActif(groupe.actif)] : undefined;
  const options = devisesDeSaisie(cotation, taux);
  const [deviseChoisie, setDevise] = useState("");
  // Devise proposée : celle choisie, sinon celle des prix du lot, sinon l'euro (le courtier débite en euros).
  const devise = options.includes(deviseChoisie) ? deviseChoisie : (groupe?.lots[0].devisePrix ?? (options.includes("EUR") ? "EUR" : (cotation ?? "EUR")));
  const [quantite, setQuantite] = useState<string | null>(null);
  const [prix, setPrix] = useState("");
  const [frais, setFrais] = useState("");
  const [achat, setAchat] = useState<string | null>(null);
  const [date, setDate] = useState(jourDeDate(Date.now()));
  const [retirer, setRetirer] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  if (!groupe) return null;

  const revient = prixRevient(groupe, devise, cotation, taux);
  const q = quantite == null ? groupe.quantite : nombre(quantite);
  const pv = nombre(prix);
  const fr = frais.trim() ? nombre(frais) : 0;
  const pa = achat == null ? revient.prix : nombre(achat);
  const apercu = q && pv != null && fr != null ? resultatVente({ quantite: q, prixVente: pv, frais: fr, prixAchat: pa ?? undefined }) : null;
  const cle = cleActif(groupe.actif);
  const venteTotale = q != null && q >= groupe.quantite - 1e-8 && positions.every((p) => p.cle !== cle || groupe.lots.some((l) => l.id === p.id));

  const valider = () => {
    const jour = dateDeJour(date);
    if (q == null || q <= 0 || q > groupe.quantite + 1e-8) return setErreur(`Saisissez une quantité entre 0 et ${texte(groupe.quantite)}.`);
    if (pv == null || pv <= 0) return setErreur("Saisissez le prix de vente unitaire.");
    if (fr == null) return setErreur("Les frais doivent être un nombre.");
    if (achat != null && achat.trim() && pa == null) return setErreur("Le prix d'achat doit être un nombre.");
    if (jour == null) return setErreur("Saisissez la date de la vente (pas dans le futur).");
    surValider({ groupe, quantite: Math.min(q, groupe.quantite), devise, prixVente: pv, frais: fr, prixAchat: pa ?? undefined, date: jour, retirerActif: venteTotale && retirer });
  };

  const champ = (libelle: string, valeur: string, surChange: (v: string) => void, aide: string, large = "w-32", indication = "") => (
    <label className="flex flex-col gap-1 text-xs text-doux" title={aide}>
      {libelle}
      <input className={`champ ${large}`} inputMode="decimal" placeholder={indication} value={valeur} onChange={(e) => surChange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valider()} />
    </label>
  );

  return (
    <div className="carte-info space-y-3 p-4">
      <div className="text-sm font-semibold">Enregistrer une vente</div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-doux">
          Position vendue
          <select
            className="champ max-w-72"
            value={groupe.id}
            onChange={(e) => {
              setChoix(e.target.value);
              setQuantite(null);
              setAchat(null);
              setRetirer(true);
              setErreur(null);
            }}
          >
            {groupes.map((g) => (
              <option key={g.id} value={g.id}>
                {symboleAffiche(g.actif)} · {texte(g.quantite)}
                {g.plateforme ? ` · ${g.plateforme}` : ""}
              </option>
            ))}
          </select>
        </label>
        {champ("Quantité vendue", quantite ?? texte(groupe.quantite), setQuantite, "Toute la position est proposée ; réduisez pour une vente partielle.")}
        {champ("Prix de vente unitaire", prix, setPrix, "Prix d'exécution d'une unité, hors frais")}
        {champ("Frais", frais, setFrais, "Frais de la vente, déduits du montant encaissé", "w-20", "0")}
        {champ("Prix d'achat unitaire", achat ?? (revient.prix == null ? "" : texte(Number(revient.prix.toFixed(6)))), setAchat, "Prix de revient moyen d'une unité. Repris de vos lots ; corrigez-le si besoin.", "w-32", "inconnu")}
        {options.length > 1 && (
          <label className="flex flex-col gap-1 text-xs text-doux" title="Devise de tous les montants de cette vente ; ils sont enregistrés tels quels.">
            Devise
            <select
              className="champ"
              value={devise}
              onChange={(e) => {
                setDevise(e.target.value);
                setAchat(null);
              }}
            >
              {options.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs text-doux">
          Date de vente
          <input type="date" className="champ w-36" max={jourDeDate(Date.now())} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {achat == null && revient.converti && <p className="m-0 text-xs text-alerte">Le prix d'achat est converti en {devise} au taux du jour : remplacez-le par le montant réellement payé.</p>}
      {apercu && (
        <p className="m-0 text-sm">
          Encaissé : <span className="font-mono">{montant(apercu.encaisse, devise)}</span>
          {apercu.investi != null && (
            <>
              {" · "}Investi : <span className="font-mono">{montant(apercu.investi, devise)}</span>
              {" · "}Résultat :{" "}
              <span className={`font-mono font-semibold ${classePct(apercu.gain)}`}>
                {signe(apercu.gain!, devise)} ({formaterPct(apercu.pct)})
              </span>
            </>
          )}
        </p>
      )}
      {venteTotale && (
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={retirer} onChange={(e) => setRetirer(e.target.checked)} />
          Retirer aussi {symboleAffiche(groupe.actif)} de ma liste de suivi (ses alertes sont supprimées)
        </label>
      )}
      {erreur && <p className="m-0 text-xs text-baisse">{erreur}</p>}
      <div className="flex gap-2">
        <button className="bouton bouton-actif" onClick={valider}>
          Enregistrer la vente
        </button>
        <button className="bouton" onClick={surAnnuler}>
          Annuler
        </button>
      </div>
    </div>
  );
}

export function TableVentes({ ventes, surAnnuler }: { ventes: Vente[]; surAnnuler: (v: Vente) => void }) {
  const [aConfirmer, setAConfirmer] = useState<string | null>(null);
  if (!ventes.length) return <p className="text-doux">Aucune vente enregistrée. Utilisez « Vendre » pour en saisir une.</p>;
  const colonnes: [string, boolean][] = [["Date", false], ["Actif", false], ["Quantité", true], ["Prix de vente", true], ["Frais", true], ["Investi", true], ["Encaissé", true], ["Résultat", true], ["Plateforme", false], ["", true]];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {gainsParAnnee(ventes).map((t) => (
          <span key={`${t.annee}-${t.devise}`} className="puce">
            {t.annee} : <span className={`font-mono ${classePct(t.gain)}`}>{signe(t.gain, t.devise)}</span>
          </span>
        ))}
      </div>
      <div className="max-h-[480px] overflow-auto rounded-2xl border border-ligne">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 bg-accent-doux">
            <tr className="border-b border-ligne text-xs text-doux">
              {colonnes.map(([titre, droite]) => (
                <th key={titre} className={`px-2 py-2 font-normal ${droite ? "text-right" : "text-left"}`}>
                  {titre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...ventes]
              .sort((a, b) => b.date - a.date)
              .map((v) => {
                const r = resultatVente(v);
                return (
                  <tr key={v.id} className="border-b border-ligne last:border-0">
                    <td className="whitespace-nowrap px-2 py-1.5 text-doux">{new Date(v.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="px-2">
                      <span className="flex items-center gap-1.5 font-semibold" title={v.actif.nom}>
                        <IconeActif actif={v.actif} taille={18} />
                        {symboleAffiche(v.actif)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 text-right font-mono">{texte(v.quantite)}</td>
                    <td className="whitespace-nowrap px-2 text-right font-mono">
                      {formaterPrix(v.prixVente)} <span className="text-xs text-doux">{v.devise}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 text-right font-mono text-doux">{montant(v.frais, v.devise)}</td>
                    <td className="whitespace-nowrap px-2 text-right font-mono">{r.investi == null ? "—" : montant(r.investi, v.devise)}</td>
                    <td className="whitespace-nowrap px-2 text-right font-mono">{montant(r.encaisse, v.devise)}</td>
                    <td className={`whitespace-nowrap px-2 text-right font-mono ${classePct(r.gain)}`}>{r.gain == null ? "—" : `${signe(r.gain, v.devise)} (${formaterPct(r.pct)})`}</td>
                    <td className="px-2 text-doux">{v.plateforme ?? "—"}</td>
                    <td className="whitespace-nowrap px-2 text-right">
                      {aConfirmer === v.id ? (
                        <button className="bouton !py-0.5 text-xs" onClick={() => surAnnuler(v)} onBlur={() => setAConfirmer(null)} autoFocus>
                          Confirmer l'annulation
                        </button>
                      ) : (
                        <button className="bouton-icone" title="Annuler cette vente : la quantité revient dans le portefeuille" aria-label="Annuler cette vente" onClick={() => setAConfirmer(v.id)}>
                          <Undo2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
